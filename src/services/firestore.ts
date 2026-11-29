import {
  addDoc,
  collection,
  DocumentReference,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import firebaseConfig from '../../firebase-applet-config.json';

export { auth, db };

export interface PropertyStructureNode {
  type: string;
  length?: number;
  keys?: Record<string, PropertyStructureNode>;
  sampleItemTypes?: string[];
}

export interface PropertyWriteDiagnostic {
  database: {
    projectId: string;
    firestoreDatabaseId: string;
  };
  operation: 'addDoc' | 'setDoc' | 'updateDoc';
  collectionPath: string;
  documentId?: string;
  authState: {
    ready: boolean;
    authenticated: boolean;
    uid: string | null;
    emailVerified: boolean;
    providerIds: string[];
  };
  ownershipCheck: {
    field: 'ownerId';
    hasOwnerId: boolean;
    payloadOwnerId: unknown;
    matchesAuthUid: boolean;
  };
  payloadSummary: {
    topLevelKeyCount: number;
    keys: string[];
    undefinedKeys: string[];
    structure: Record<string, PropertyStructureNode>;
  };
  validatedAt: string;
}

function describeValueStructure(value: unknown, depth = 0): PropertyStructureNode {
  if (value === null) return { type: 'null' };
  if (value === undefined) return { type: 'undefined' };

  if (typeof value === 'string') {
    return { type: 'string', length: value.length };
  }
  if (typeof value === 'number') {
    return { type: Number.isInteger(value) ? 'int' : 'number' };
  }
  if (typeof value === 'boolean') {
    return { type: 'boolean' };
  }

  if (Array.isArray(value)) {
    const sampleTypes = Array.from(
      new Set(value.slice(0, 5).map((item) => describeValueStructure(item, depth + 1).type))
    );
    return {
      type: 'list',
      length: value.length,
      sampleItemTypes: sampleTypes,
    };
  }

  if (typeof value === 'object') {
    const protoName = Object.getPrototypeOf(value)?.constructor?.name;
    if (protoName && protoName !== 'Object') {
      // e.g. FieldValue (serverTimestamp) or Timestamp
      return { type: `firestore:${protoName}` };
    }
    if ('_methodName' in (value as Record<string, unknown>)) {
      return {
        type: `firestore:${String((value as { _methodName?: unknown })._methodName || 'FieldValue')}`,
      };
    }

    const record = value as Record<string, unknown>;
    const objKeys = Object.keys(record);
    if (depth >= 2) {
      return { type: 'map', length: objKeys.length };
    }
    const nested: Record<string, PropertyStructureNode> = {};
    for (const k of objKeys) {
      nested[k] = describeValueStructure(record[k], depth + 1);
    }
    return {
      type: 'map',
      length: objKeys.length,
      keys: nested,
    };
  }

  return { type: typeof value };
}

/**
 * Validates Firebase Auth readiness and ownership consistency, inspects the exact
 * field-by-field structure of a property payload without exposing secrets, and
 * emits the diagnostic report to a hidden (Verbose/Debug) console log prior to writing.
 */
export async function validateAndLogPropertyWriteDiagnostic(params: {
  operation: 'addDoc' | 'setDoc' | 'updateDoc';
  collectionPath: string;
  documentId?: string;
  propertyPayload: Record<string, unknown>;
  requireOwnerId?: boolean;
}): Promise<PropertyWriteDiagnostic> {
  await auth.authStateReady();
  const currentUser = auth.currentUser;

  const keys = Object.keys(params.propertyPayload);
  const undefinedKeys = keys.filter((k) => params.propertyPayload[k] === undefined);
  const structure: Record<string, PropertyStructureNode> = {};
  for (const key of keys) {
    structure[key] = describeValueStructure(params.propertyPayload[key], 0);
  }

  const hasOwnerId = 'ownerId' in params.propertyPayload;
  const payloadOwnerId = params.propertyPayload.ownerId;
  const matchesAuthUid = Boolean(
    currentUser && typeof payloadOwnerId === 'string' && payloadOwnerId === currentUser.uid
  );

  const diagnostic: PropertyWriteDiagnostic = {
    database: {
      projectId: firebaseConfig.projectId,
      firestoreDatabaseId: firebaseConfig.firestoreDatabaseId,
    },
    operation: params.operation,
    collectionPath: params.collectionPath,
    documentId: params.documentId,
    authState: {
      ready: true,
      authenticated: Boolean(currentUser),
      uid: currentUser?.uid ?? null,
      emailVerified: Boolean(currentUser?.emailVerified),
      providerIds: currentUser?.providerData?.map((p) => p.providerId).filter(Boolean) ?? [],
    },
    ownershipCheck: {
      field: 'ownerId',
      hasOwnerId,
      payloadOwnerId: typeof payloadOwnerId === 'string' ? payloadOwnerId : typeof payloadOwnerId,
      matchesAuthUid,
    },
    payloadSummary: {
      topLevelKeyCount: keys.length,
      keys,
      undefinedKeys,
      structure,
    },
    validatedAt: new Date().toISOString(),
  };

  // Hidden console log (visible only when DevTools Verbose/Debug level is enabled)
  console.debug('[GharSetu Hidden Diagnostic] Pre-write property check:', diagnostic);

  if (!currentUser) {
    throw new Error('Please sign in as an owner before creating a property.');
  }

  if (params.requireOwnerId !== false && (!hasOwnerId || !matchesAuthUid)) {
    throw new Error(
      `Ownership validation failed: expected ownerId="${currentUser.uid}", received=${String(payloadOwnerId)}`
    );
  }

  return diagnostic;
}

/**
 * Executes an authenticated `addDoc(collection(db, 'properties'), ...)` write
 * after running auth-state validation and hidden structural diagnostics.
 */
export async function addPropertyDocumentWithDiagnostics(
  propertyData: Record<string, unknown>
): Promise<DocumentReference> {
  const collectionPath = 'properties';
  await auth.authStateReady();
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Please sign in as an owner before creating a property.');
  }

  const normalizedPayload: Record<string, unknown> = {
    ...propertyData,
    ownerId: currentUser.uid,
  };

  await validateAndLogPropertyWriteDiagnostic({
    operation: 'addDoc',
    collectionPath,
    propertyPayload: normalizedPayload,
    requireOwnerId: true,
  });

  try {
    return await addDoc(collection(db, collectionPath), normalizedPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, collectionPath);
  }
}
