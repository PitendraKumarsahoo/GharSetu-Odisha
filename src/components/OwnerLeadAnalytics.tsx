import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  BarChart3,
  Calendar,
  Eye,
  Filter,
  IndianRupee,
  MessageSquare,
  Share2,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  formatINR,
  formatTimestamp,
  getIstDateKey,
} from '../lib/marketplaceService';
import {
  EnquiryItem,
  PropertyDailyStat,
  PropertyListing,
} from '../types/marketplace';

interface OwnerLeadAnalyticsProps {
  properties: PropertyListing[];
  enquiries: EnquiryItem[];
  dailyStats: PropertyDailyStat[];
  onUpdateEnquiryStatus: (enquiryId: string, status: EnquiryItem['status']) => Promise<void>;
  onViewEnquiriesTab: () => void;
}

type TimeRangeDays = 7 | 14 | 30 | 90;
type ChartMetricMode = 'both' | 'inquiries' | 'views';
type PropertySortKey = 'views' | 'enquiries' | 'conversion' | 'shares';

interface DailyBucket {
  dateKey: string;
  shortLabel: string;
  fullLabel: string;
  views: number;
  enquiries: number;
  shares: number;
}

function toDateFromUnknown(ts: unknown): Date | null {
  if (!ts) return null;
  if (
    typeof ts === 'object' &&
    ts !== null &&
    'toDate' in ts &&
    typeof (ts as { toDate: () => Date }).toDate === 'function'
  ) {
    return (ts as { toDate: () => Date }).toDate();
  }
  if (typeof ts === 'string' || typeof ts === 'number') {
    const d = new Date(ts);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  return null;
}

const STATUS_META: Array<{
  key: EnquiryItem['status'];
  label: string;
  barClass: string;
}> = [
  {
    key: 'new',
    label: 'New',
    barClass: 'bg-[#F58A35]',
  },
  {
    key: 'contacted',
    label: 'Contacted',
    barClass: 'bg-[#5146E5]',
  },
  {
    key: 'interested',
    label: 'Interested',
    barClass: 'bg-[#0DAB9A]',
  },
  {
    key: 'closed',
    label: 'Closed',
    barClass: 'bg-[#8B5CF6]',
  },
  {
    key: 'spam',
    label: 'Spam',
    barClass: 'bg-rose-500',
  },
];

export const OwnerLeadAnalytics: React.FC<OwnerLeadAnalyticsProps> = ({
  properties,
  enquiries,
  dailyStats,
  onUpdateEnquiryStatus,
  onViewEnquiriesTab,
}) => {
  const [rangeDays, setRangeDays] = useState<TimeRangeDays>(14);
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>('all');
  const [metricMode, setMetricMode] = useState<ChartMetricMode>('both');
  const [sortBy, setSortBy] = useState<PropertySortKey>('enquiries');
  const [statusFilter, setStatusFilter] = useState<'all' | EnquiryItem['status']>('all');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [updatingEnquiryId, setUpdatingEnquiryId] = useState<string | null>(null);

  const activePortfolio = useMemo(
    () => properties.filter((p) => p.status !== 'archived' && p.status !== 'removed'),
    [properties]
  );

  const scopedProperties = useMemo(
    () =>
      selectedPropertyId === 'all'
        ? activePortfolio
        : activePortfolio.filter((p) => p.id === selectedPropertyId),
    [activePortfolio, selectedPropertyId]
  );

  const scopedEnquiries = useMemo(
    () =>
      selectedPropertyId === 'all'
        ? enquiries
        : enquiries.filter((e) => e.propertyId === selectedPropertyId),
    [enquiries, selectedPropertyId]
  );

  const scopedStats = useMemo(
    () =>
      selectedPropertyId === 'all'
        ? dailyStats
        : dailyStats.filter((s) => s.propertyId === selectedPropertyId),
    [dailyStats, selectedPropertyId]
  );

  const dailySeries = useMemo<DailyBucket[]>(() => {
    const statMap = new Map<string, { views: number; enquiries: number; shares: number }>();
    for (const s of scopedStats) {
      const prev = statMap.get(s.date) || { views: 0, enquiries: 0, shares: 0 };
      statMap.set(s.date, {
        views: prev.views + (s.viewsCount || 0),
        enquiries: prev.enquiries + (s.enquiriesCount || 0),
        shares: prev.shares + (s.sharesCount || 0),
      });
    }

    const enquiryCountByDate = new Map<string, number>();
    for (const enq of scopedEnquiries) {
      const d = toDateFromUnknown(enq.createdAt);
      if (!d) continue;
      const key = getIstDateKey(d);
      enquiryCountByDate.set(key, (enquiryCountByDate.get(key) || 0) + 1);
    }

    const buckets: DailyBucket[] = [];
    const now = new Date();
    for (let offset = rangeDays - 1; offset >= 0; offset -= 1) {
      const dayDate = new Date(now.getTime() - offset * 86400000);
      const dateKey = getIstDateKey(dayDate);
      const stat = statMap.get(dateKey) || { views: 0, enquiries: 0, shares: 0 };
      const enquiryDocs = enquiryCountByDate.get(dateKey) || 0;

      buckets.push({
        dateKey,
        shortLabel: dayDate.toLocaleDateString('en-IN', {
          timeZone: 'Asia/Kolkata',
          day: 'numeric',
          month: 'short',
        }),
        fullLabel: dayDate.toLocaleDateString('en-IN', {
          timeZone: 'Asia/Kolkata',
          weekday: 'short',
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        }),
        views: stat.views,
        enquiries: Math.max(stat.enquiries, enquiryDocs),
        shares: stat.shares,
      });
    }
    return buckets;
  }, [rangeDays, scopedStats, scopedEnquiries]);

  const summary = useMemo(() => {
    const windowViews = dailySeries.reduce((acc, b) => acc + b.views, 0);
    const windowEnquiries = dailySeries.reduce((acc, b) => acc + b.enquiries, 0);
    const windowShares = dailySeries.reduce((acc, b) => acc + b.shares, 0);

    const lifetimeViews = scopedProperties.reduce((acc, p) => acc + (p.viewsCount || 0), 0);
    const lifetimeEnquiries = Math.max(
      scopedEnquiries.length,
      scopedProperties.reduce((acc, p) => acc + (p.enquiriesCount || 0), 0)
    );
    const lifetimeShares = scopedProperties.reduce((acc, p) => acc + (p.sharesCount || 0), 0);

    const allTrackedViews = scopedStats.reduce((acc, s) => acc + (s.viewsCount || 0), 0);
    const legacyUntrackedViews = Math.max(0, lifetimeViews - allTrackedViews);

    const conversionRate =
      lifetimeViews > 0 ? ((scopedEnquiries.length / lifetimeViews) * 100).toFixed(1) : '0.0';
    const highIntentCount = scopedEnquiries.filter(
      (e) => e.status === 'interested' || e.status === 'contacted'
    ).length;

    const budgets = scopedEnquiries
      .map((e) => Number(e.budget || 0))
      .filter((b) => Number.isFinite(b) && b > 0);
    const avgTenantBudget =
      budgets.length > 0
        ? Math.round(budgets.reduce((a, b) => a + b, 0) / budgets.length)
        : 0;
    const avgAskingRent =
      scopedProperties.length > 0
        ? Math.round(
            scopedProperties.reduce((a, p) => a + (p.monthlyRent || 0), 0) /
              scopedProperties.length
          )
        : 0;

    return {
      windowViews,
      windowEnquiries,
      windowShares,
      lifetimeViews,
      lifetimeEnquiries,
      lifetimeShares,
      legacyUntrackedViews,
      conversionRate,
      highIntentCount,
      avgTenantBudget,
      avgAskingRent,
    };
  }, [dailySeries, scopedProperties, scopedEnquiries, scopedStats]);

  const statusCounts = useMemo(() => {
    const map: Record<EnquiryItem['status'], number> = {
      new: 0,
      contacted: 0,
      interested: 0,
      closed: 0,
      spam: 0,
    };
    for (const enq of scopedEnquiries) {
      if (enq.status in map) map[enq.status] += 1;
    }
    return map;
  }, [scopedEnquiries]);

  const tenantMix = useMemo(() => {
    const counts = new Map<string, number>();
    for (const enq of scopedEnquiries) {
      const label = enq.tenantType?.trim() || 'Unspecified';
      counts.set(label, (counts.get(label) || 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count);
  }, [scopedEnquiries]);

  const propertyRows = useMemo(() => {
    const rows = activePortfolio.map((prop) => {
      const views = prop.viewsCount || 0;
      const enquiryMatches = enquiries.filter((e) => e.propertyId === prop.id).length;
      const leadCount = Math.max(enquiryMatches, prop.enquiriesCount || 0);
      const shares = prop.sharesCount || 0;
      const conversion = views > 0 ? (leadCount / views) * 100 : 0;
      return { prop, views, leadCount, shares, conversion };
    });

    return rows.sort((a, b) => {
      if (sortBy === 'views') return b.views - a.views;
      if (sortBy === 'shares') return b.shares - a.shares;
      if (sortBy === 'conversion') return b.conversion - a.conversion;
      return b.leadCount - a.leadCount || b.views - a.views;
    });
  }, [activePortfolio, enquiries, sortBy]);

  const recentLeads = useMemo(() => {
    const list =
      statusFilter === 'all'
        ? scopedEnquiries
        : scopedEnquiries.filter((e) => e.status === statusFilter);
    return [...list]
      .sort((a, b) => {
        const msA = toDateFromUnknown(a.createdAt)?.getTime() || 0;
        const msB = toDateFromUnknown(b.createdAt)?.getTime() || 0;
        return msB - msA;
      })
      .slice(0, 8);
  }, [scopedEnquiries, statusFilter]);

  const chartWidth = 760;
  const chartHeight = 250;
  const padLeft = 42;
  const padRight = 42;
  const padTop = 20;
  const padBottom = 34;
  const innerWidth = chartWidth - padLeft - padRight;
  const innerHeight = chartHeight - padTop - padBottom;

  const maxViews = Math.max(4, ...dailySeries.map((d) => d.views));
  const maxInquiries = Math.max(2, ...dailySeries.map((d) => d.enquiries));
  const maxShares = Math.max(2, ...dailySeries.map((d) => d.shares));

  const slotWidth = dailySeries.length > 0 ? innerWidth / dailySeries.length : innerWidth;
  const barWidth = Math.max(4, Math.min(26, slotWidth * 0.54));

  const getXCenter = (idx: number) => padLeft + slotWidth * idx + slotWidth / 2;
  const getViewY = (val: number) =>
    padTop + innerHeight - (val / maxViews) * innerHeight;
  const getEnquiryY = (val: number) =>
    padTop + innerHeight - (val / maxInquiries) * innerHeight;
  const getShareY = (val: number) =>
    padTop + innerHeight - (val / maxShares) * innerHeight;

  const overlayPoints = dailySeries
    .map((d, idx) => {
      const yVal =
        metricMode === 'views' ? getShareY(d.shares) : getEnquiryY(d.enquiries);
      return `${getXCenter(idx).toFixed(1)},${yVal.toFixed(1)}`;
    })
    .join(' ');

  const overlayAreaPoints =
    dailySeries.length > 0
      ? `${getXCenter(0).toFixed(1)},${(padTop + innerHeight).toFixed(1)} ${overlayPoints} ${getXCenter(
          dailySeries.length - 1
        ).toFixed(1)},${(padTop + innerHeight).toFixed(1)}`
      : '';

  const activeBucket =
    hoveredIdx !== null && hoveredIdx >= 0 && hoveredIdx < dailySeries.length
      ? dailySeries[hoveredIdx]
      : dailySeries[dailySeries.length - 1];

  const xTickStep = rangeDays === 7 ? 1 : rangeDays === 14 ? 2 : rangeDays === 30 ? 5 : 15;

  return (
    <div className="mt-6 space-y-6">
      {/* Filter & Controls Toolbar */}
      <div className="surface-architectural flex flex-col gap-3 rounded-[16px] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#64748B]">
            <Filter className="h-3.5 w-3.5 text-[#5146E5]" />
            <span>Listing:</span>
          </div>
          <select
            aria-label="Filter analytics by property"
            value={selectedPropertyId}
            onChange={(e) => setSelectedPropertyId(e.target.value)}
            className="max-w-[260px] rounded-[10px] border border-[#E8EAF0] bg-[#F8FAFC] px-3 py-1.5 text-[12px] font-medium text-[#172033] focus:border-[#5146E5] focus:bg-[#FFFFFF] focus:outline-none"
          >
            <option value="all">All Properties ({activePortfolio.length})</option>
            {activePortfolio.map((p) => (
              <option key={p.id} value={p.id}>
                {p.propertyCode} · {p.title}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Analytics time range"
            className="inline-flex rounded-[10px] border border-[#E8EAF0] bg-[#F8FAFC] p-0.5"
          >
            {([7, 14, 30, 90] as TimeRangeDays[]).map((days) => (
              <button
                key={days}
                type="button"
                onClick={() => {
                  setRangeDays(days);
                  setHoveredIdx(null);
                }}
                className={`rounded-[8px] px-2.5 py-1 text-[12px] font-semibold transition-all ${
                  rangeDays === days
                    ? 'bg-gradient-to-r from-[#5146E5] to-[#8B5CF6] text-white shadow-xs'
                    : 'text-[#64748B] hover:text-[#172033]'
                }`}
              >
                {days}D
              </button>
            ))}
          </div>

          <div
            role="group"
            aria-label="Chart metric view"
            className="inline-flex rounded-[10px] border border-[#E8EAF0] bg-[#F8FAFC] p-0.5"
          >
            {(
              [
                { id: 'both', label: 'Views & Leads' },
                { id: 'inquiries', label: 'Inquiries' },
                { id: 'views', label: 'Views & Shares' },
              ] as const
            ).map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setMetricMode(mode.id)}
                className={`rounded-[8px] px-2.5 py-1 text-[12px] font-medium transition-colors ${
                  metricMode === mode.id
                    ? 'bg-[#FFFFFF] text-[#5146E5] font-semibold shadow-xs border border-[#E8EAF0]'
                    : 'text-[#64748B] hover:text-[#172033]'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="surface-architectural rounded-[16px] p-5">
          <div className="flex items-center justify-between text-[12px] font-medium text-[#64748B]">
            <span>Property Views ({rangeDays}D)</span>
            <span className="rounded-[10px] bg-[#F5F3FF] p-1.5 text-[#5146E5]">
              <Eye className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 font-mono text-[24px] font-bold text-[#172033] tabular-nums">
            {summary.windowViews}
          </p>
          <p className="mt-1 text-[11px] text-[#64748B] tabular-nums">
            {summary.lifetimeViews} lifetime total across{' '}
            {scopedProperties.length} listing{scopedProperties.length === 1 ? '' : 's'}
          </p>
        </div>

        <div className="surface-architectural rounded-[16px] p-5">
          <div className="flex items-center justify-between text-[12px] font-medium text-[#64748B]">
            <span>Tenant Inquiries ({rangeDays}D)</span>
            <span className="rounded-[10px] bg-[#FFF2E8] p-1.5 text-[#C05408]">
              <MessageSquare className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 font-mono text-[24px] font-bold text-[#C05408] tabular-nums">
            {summary.windowEnquiries}
          </p>
          <p className="mt-1 text-[11px] text-[#64748B] tabular-nums">
            {statusCounts.new} awaiting reply · {scopedEnquiries.length} all-time
          </p>
        </div>

        <div className="surface-architectural rounded-[16px] p-5">
          <div className="flex items-center justify-between text-[12px] font-medium text-[#64748B]">
            <span>View-to-Lead Rate</span>
            <span className="rounded-[10px] bg-[#E6FAF7] p-1.5 text-[#097B6E]">
              <TrendingUp className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 font-mono text-[24px] font-bold text-[#097B6E] tabular-nums">
            {summary.conversionRate}%
          </p>
          <p className="mt-1 text-[11px] text-[#64748B] tabular-nums">
            {summary.highIntentCount} active / interested tenant leads
          </p>
        </div>

        <div className="surface-architectural rounded-[16px] p-5">
          <div className="flex items-center justify-between text-[12px] font-medium text-[#64748B]">
            <span>Shares &amp; Budget Fit</span>
            <span className="rounded-[10px] bg-[#F0F6FF] p-1.5 text-[#8B5CF6]">
              <Share2 className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 font-mono text-[24px] font-bold text-[#5146E5] tabular-nums">
            {summary.lifetimeShares}
          </p>
          <p className="mt-1 text-[11px] text-[#64748B] tabular-nums">
            {summary.avgTenantBudget > 0
              ? `Avg tenant budget ${formatINR(summary.avgTenantBudget)}`
              : `${summary.windowShares} shares in last ${rangeDays} days`}
          </p>
        </div>
      </div>

      {/* Interactive Dual-Series Time Chart */}
      <section className="surface-architectural rounded-[16px] p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-[17px] font-bold text-[#172033] flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-[#5146E5]" />
              Views &amp; Tenant Inquiries Over Time
            </h2>
            <p className="mt-0.5 text-[12px] text-[#64748B]">
              Hover or tap any day to inspect view volume, tenant enquiries, and listing shares (IST).
            </p>
          </div>

          {activeBucket && (
            <div className="flex flex-wrap items-center gap-3 rounded-[12px] border border-[#DCE7FA] bg-[#F0F6FF] px-3.5 py-2 text-[12px]">
              <span className="inline-flex items-center gap-1 font-semibold text-[#172033]">
                <Calendar className="h-3.5 w-3.5 text-[#64748B]" />
                {activeBucket.fullLabel}
              </span>
              <span className="font-mono font-semibold text-[#5146E5] tabular-nums">
                {activeBucket.views} views
              </span>
              <span className="font-mono font-semibold text-[#C05408] tabular-nums">
                {activeBucket.enquiries} enquiries
              </span>
              <span className="font-mono font-medium text-[#097B6E] tabular-nums">
                {activeBucket.shares} shares
              </span>
            </div>
          )}
        </div>

        {/* Legend */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[12px]">
          <div className="flex flex-wrap items-center gap-4">
            {metricMode !== 'inquiries' && (
              <span className="inline-flex items-center gap-1.5 font-medium text-[#172033]">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#5146E5]" />
                Property Views (Left axis)
              </span>
            )}
            {metricMode !== 'views' && (
              <span className="inline-flex items-center gap-1.5 font-medium text-[#172033]">
                <span className="h-2.5 w-2.5 rounded-full bg-[#F58A35]" />
                Tenant Inquiries ({metricMode === 'both' ? 'Right axis' : 'Count'})
              </span>
            )}
            {metricMode === 'views' && (
              <span className="inline-flex items-center gap-1.5 font-medium text-[#172033]">
                <span className="h-2.5 w-2.5 rounded-full bg-[#0DAB9A]" />
                Listing Shares (Right axis)
              </span>
            )}
          </div>

          {summary.legacyUntrackedViews > 0 && (
            <span className="text-[11px] text-[#64748B]">
              Note: {summary.legacyUntrackedViews} earlier views occurred prior to daily timeline tracking and are reflected in lifetime totals.
            </span>
          )}
        </div>

        {/* Responsive SVG Chart */}
        <div className="mt-4 w-full overflow-x-auto rounded-[12px] border border-[#E8EAF0] bg-[#F8FAFC] p-2">
          <svg
            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
            className="h-64 w-full min-w-[540px] select-none"
            role="img"
            aria-label="Daily property views and tenant inquiries chart"
            onMouseLeave={() => setHoveredIdx(null)}
          >
            {/* Horizontal gridlines */}
            {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
              const y = padTop + innerHeight * (1 - ratio);
              const leftLabel =
                metricMode === 'inquiries'
                  ? Math.round(maxInquiries * ratio)
                  : Math.round(maxViews * ratio);
              const rightLabel =
                metricMode === 'views'
                  ? Math.round(maxShares * ratio)
                  : Math.round(maxInquiries * ratio);

              return (
                <g key={ratio}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={chartWidth - padRight}
                    y2={y}
                    stroke="rgba(23, 32, 51, 0.10)"
                    strokeDasharray={ratio === 0 ? undefined : '3 3'}
                  />
                  <text
                    x={padLeft - 8}
                    y={y + 3}
                    textAnchor="end"
                    fontSize="10"
                    fill="#64748B"
                    className="font-mono"
                  >
                    {leftLabel}
                  </text>
                  {metricMode !== 'inquiries' && (
                    <text
                      x={chartWidth - padRight + 8}
                      y={y + 3}
                      textAnchor="start"
                      fontSize="10"
                      fill={metricMode === 'views' ? '#097B6E' : '#C05408'}
                      className="font-mono"
                    >
                      {rightLabel}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Hover vertical band */}
            {hoveredIdx !== null && dailySeries[hoveredIdx] && (
              <rect
                x={padLeft + slotWidth * hoveredIdx}
                y={padTop}
                width={slotWidth}
                height={innerHeight}
                fill="#5146E5"
                opacity="0.10"
                rx="4"
              />
            )}

            {/* Bars */}
            {dailySeries.map((d, idx) => {
              const val = metricMode === 'inquiries' ? d.enquiries : d.views;
              const y = metricMode === 'inquiries' ? getEnquiryY(val) : getViewY(val);
              const h = Math.max(0, padTop + innerHeight - y);
              const x = getXCenter(idx) - barWidth / 2;
              const isHovered = hoveredIdx === idx;
              const barColor =
                metricMode === 'inquiries'
                  ? isHovered
                    ? '#E26713'
                    : '#F58A35'
                  : isHovered
                    ? '#8B5CF6'
                    : '#5146E5';

              return (
                <g key={d.dateKey}>
                  {h > 0 && (
                    <rect
                      x={x}
                      y={y}
                      width={barWidth}
                      height={h}
                      rx={Math.min(4, barWidth / 2)}
                      fill={barColor}
                      opacity={metricMode === 'both' ? 0.9 : 0.96}
                    />
                  )}
                </g>
              );
            })}

            {/* Overlay Line & Area (Inquiries or Shares) */}
            {metricMode !== 'inquiries' && dailySeries.length > 1 && (
              <>
                <polygon
                  points={overlayAreaPoints}
                  fill={metricMode === 'views' ? '#0DAB9A' : '#F58A35'}
                  opacity="0.14"
                />
                <polyline
                  fill="none"
                  stroke={metricMode === 'views' ? '#0DAB9A' : '#F58A35'}
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={overlayPoints}
                />
              </>
            )}

            {/* Overlay Points */}
            {metricMode !== 'inquiries' &&
              dailySeries.map((d, idx) => {
                const cy =
                  metricMode === 'views' ? getShareY(d.shares) : getEnquiryY(d.enquiries);
                const val = metricMode === 'views' ? d.shares : d.enquiries;
                const isHovered = hoveredIdx === idx;
                if (val === 0 && !isHovered && rangeDays > 14) return null;
                return (
                  <circle
                    key={`pt-${d.dateKey}`}
                    cx={getXCenter(idx)}
                    cy={cy}
                    r={isHovered ? 5 : val > 0 ? 3.5 : 2}
                    fill={val > 0 || isHovered ? (metricMode === 'views' ? '#0DAB9A' : '#F58A35') : '#94A3B8'}
                    stroke="#FFFFFF"
                    strokeWidth="1.5"
                  />
                );
              })}

            {/* X-axis ticks */}
            {dailySeries.map((d, idx) => {
              const showTick =
                idx === 0 || idx === dailySeries.length - 1 || idx % xTickStep === 0;
              if (!showTick) return null;
              return (
                <text
                  key={`tick-${d.dateKey}`}
                  x={getXCenter(idx)}
                  y={chartHeight - 10}
                  textAnchor="middle"
                  fontSize="10"
                  fill={hoveredIdx === idx ? '#5146E5' : '#64748B'}
                  fontWeight={hoveredIdx === idx ? 700 : 500}
                >
                  {d.shortLabel}
                </text>
              );
            })}

            {/* Invisible interactive hover/tap targets per day */}
            {dailySeries.map((d, idx) => (
              <rect
                key={`hit-${d.dateKey}`}
                x={padLeft + slotWidth * idx}
                y={padTop}
                width={slotWidth}
                height={innerHeight + padBottom}
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIdx(idx)}
                onClick={() => setHoveredIdx(idx)}
              />
            ))}
          </svg>
        </div>
      </section>

      {/* Two-Column Intelligence Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Enquiry Funnel & Tenant Demand */}
        <section className="surface-architectural rounded-[16px] p-5 sm:p-6 lg:col-span-5 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-[16px] font-bold text-[#172033]">
                Lead Status Pipeline
              </h3>
              <p className="text-[12px] text-[#64748B]">
                Click any status bar to filter recent tenant enquiries below.
              </p>
            </div>
            <button
              type="button"
              onClick={onViewEnquiriesTab}
              className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#5146E5] hover:underline"
            >
              All Enquiries
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="space-y-3">
            {STATUS_META.map((item) => {
              const count = statusCounts[item.key];
              const pct =
                scopedEnquiries.length > 0
                  ? Math.round((count / scopedEnquiries.length) * 100)
                  : 0;
              const isActive = statusFilter === item.key;

              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() =>
                    setStatusFilter((prev) => (prev === item.key ? 'all' : item.key))
                  }
                  className={`w-full rounded-[12px] border p-2.5 text-left transition-colors ${
                    isActive
                      ? 'border-[#5146E5] bg-[#F5F3FF]'
                      : 'border-[#E8EAF0] bg-[#F8FAFC] hover:border-[#5146E5]/40 hover:bg-[#FFFFFF]'
                  }`}
                >
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="font-semibold text-[#172033]">{item.label}</span>
                    <span className="font-mono text-[#64748B] tabular-nums">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#E8EAF0]">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${item.barClass}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Tenant Profile & Budget Insights */}
          <div className="border-t border-[#E8EAF0] pt-5">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-[#0DAB9A]" />
              Tenant Profile Demand
            </h4>
            {tenantMix.length === 0 ? (
              <p className="mt-2 text-[12px] text-[#64748B]">
                Tenant categories appear once enquiries arrive on your listings.
              </p>
            ) : (
              <div className="mt-2.5 flex flex-wrap gap-2">
                {tenantMix.map((t) => (
                  <span
                    key={t.label}
                    className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#E8EAF0] bg-[#F8FAFC] px-2.5 py-1 text-[12px] font-medium text-[#172033]"
                  >
                    <span>{t.label}</span>
                    <span className="font-mono font-bold text-[#5146E5] tabular-nums">
                      {t.count}
                    </span>
                  </span>
                ))}
              </div>
            )}

            {summary.avgTenantBudget > 0 && summary.avgAskingRent > 0 && (
              <div className="mt-4 flex items-center justify-between rounded-[12px] border border-[#0DAB9A]/30 bg-[#E6FAF7] px-3.5 py-2.5 text-[12px]">
                <span className="inline-flex items-center gap-1.5 font-medium text-[#172033]">
                  <IndianRupee className="h-3.5 w-3.5 text-[#097B6E]" />
                  Avg. Tenant Budget vs. Asking
                </span>
                <span className="font-mono font-bold text-[#097B6E] tabular-nums">
                  {formatINR(summary.avgTenantBudget)} / {formatINR(summary.avgAskingRent)}
                </span>
              </div>
            )}
          </div>
        </section>

        {/* Right: Property-by-Property Performance Leaderboard */}
        <section className="surface-architectural rounded-[16px] p-5 sm:p-6 lg:col-span-7">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-display text-[16px] font-bold text-[#172033]">
                Listing Engagement &amp; Conversion
              </h3>
              <p className="text-[12px] text-[#64748B]">
                Click any row to isolate that property in the timeline above.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'enquiries', label: 'Inquiries' },
                  { id: 'views', label: 'Views' },
                  { id: 'conversion', label: 'Conv. %' },
                  { id: 'shares', label: 'Shares' },
                ] as const
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSortBy(s.id)}
                  className={`rounded-[10px] border px-2.5 py-1 text-[11px] font-semibold transition-all ${
                    sortBy === s.id
                      ? 'bg-gradient-to-r from-[#5146E5] to-[#8B5CF6] text-white border-transparent'
                      : 'border-[#E8EAF0] bg-[#FFFFFF] text-[#64748B] hover:bg-[#F5F3FF] hover:text-[#172033]'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {propertyRows.length === 0 ? (
            <div className="mt-6 rounded-[14px] border border-dashed border-[#E8EAF0] bg-[#F8FAFC] p-8 text-center text-[12px] text-[#64748B]">
              Publish a rental listing to track property views and tenant leads.
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-[12px]">
                <thead>
                  <tr className="border-b border-[#E8EAF0] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                    <th className="pb-2.5 pr-3">Property</th>
                    <th className="pb-2.5 px-2 text-right">Views</th>
                    <th className="pb-2.5 px-2 text-right">Inquiries</th>
                    <th className="pb-2.5 px-2 text-right">Shares</th>
                    <th className="pb-2.5 pl-2 text-right">Conv. Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8EAF0]">
                  {propertyRows.map(({ prop, views, leadCount, shares, conversion }) => {
                    const isSelected = selectedPropertyId === prop.id;
                    return (
                      <tr
                        key={prop.id}
                        onClick={() =>
                          setSelectedPropertyId((prev) =>
                            prev === prop.id ? 'all' : prop.id
                          )
                        }
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-[#F5F3FF]' : 'hover:bg-[#F8FAFC]'
                        }`}
                      >
                        <td className="py-3 pr-3">
                          <p className="font-semibold text-[#172033] line-clamp-1">
                            {prop.title}
                          </p>
                          <p className="text-[11px] text-[#64748B]">
                            <span className="font-mono text-[#5146E5]">{prop.propertyCode}</span> · {prop.locality},{' '}
                            {prop.districtName} · {formatINR(prop.monthlyRent)}/mo
                          </p>
                        </td>
                        <td className="py-3 px-2 text-right font-mono font-semibold text-[#5146E5] tabular-nums">
                          {views}
                        </td>
                        <td className="py-3 px-2 text-right font-mono font-semibold text-[#C05408] tabular-nums">
                          {leadCount}
                        </td>
                        <td className="py-3 px-2 text-right font-mono text-[#64748B] tabular-nums">
                          {shares}
                        </td>
                        <td className="py-3 pl-2 text-right">
                          <span className="inline-flex rounded-[8px] bg-[#E6FAF7] px-2 py-0.5 font-mono font-semibold text-[#097B6E] tabular-nums">
                            {conversion.toFixed(1)}%
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Filtered Recent Lead Activity */}
      <section className="surface-architectural rounded-[16px] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8EAF0] pb-3">
          <div>
            <h3 className="font-display text-[16px] font-bold text-[#172033]">
              Recent Lead Activity
            </h3>
            <p className="text-[12px] text-[#64748B]">
              {statusFilter === 'all'
                ? 'Latest tenant enquiries across your selected listings.'
                : `Filtered by status: ${statusFilter}`}
            </p>
          </div>
          {statusFilter !== 'all' && (
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className="rounded-[10px] border border-[#E8EAF0] bg-[#FFFFFF] px-3 py-1 text-[12px] font-medium text-[#172033] hover:bg-[#F5F3FF]"
            >
              Clear status filter
            </button>
          )}
        </div>

        {recentLeads.length === 0 ? (
          <div className="py-8 text-center text-[12px] text-[#64748B]">
            No matching tenant enquiries found for the current filter.
            {scopedProperties.length > 0 && (
              <span className="block mt-1">
                Tip: Share your listing links or{' '}
                <Link
                  to={`/property/${scopedProperties[0].slug || scopedProperties[0].id}`}
                  className="font-semibold text-[#5146E5] underline"
                >
                  preview your top listing
                </Link>
                .
              </span>
            )}
          </div>
        ) : (
          <div className="mt-4 divide-y divide-[#E8EAF0]">
            {recentLeads.map((enq) => (
              <div
                key={enq.id}
                className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-[12px]">
                    <span className="font-mono font-semibold text-[#097B6E]">
                      {enq.propertyCode}
                    </span>
                    <span className="font-medium text-[#172033]">{enq.propertyTitle}</span>
                    <span className="text-[#64748B]/60">·</span>
                    <span className="text-[#64748B]">{formatTimestamp(enq.createdAt)}</span>
                  </div>
                  <p className="mt-1 text-[13px] font-semibold text-[#172033]">
                    {enq.visitorName} ·{' '}
                    <a
                      href={`tel:${enq.visitorPhone}`}
                      className="font-mono text-[#5146E5] hover:underline"
                    >
                      {enq.visitorPhone}
                    </a>{' '}
                    <span className="text-[12px] font-normal text-[#64748B]">
                      ({enq.tenantType}
                      {enq.budget ? ` · Budget ${formatINR(enq.budget)}` : ''})
                    </span>
                  </p>
                </div>

                <div className="shrink-0">
                  <select
                    aria-label={`Update status for ${enq.visitorName}`}
                    disabled={updatingEnquiryId === enq.id}
                    value={enq.status}
                    onChange={async (e) => {
                      setUpdatingEnquiryId(enq.id);
                      try {
                        await onUpdateEnquiryStatus(
                          enq.id,
                          e.target.value as EnquiryItem['status']
                        );
                      } finally {
                        setUpdatingEnquiryId(null);
                      }
                    }}
                    className="rounded-[10px] border border-[#E8EAF0] bg-[#F8FAFC] px-2.5 py-1.5 text-[12px] font-medium text-[#172033] disabled:opacity-60 focus:border-[#5146E5] focus:bg-[#FFFFFF] focus:outline-none"
                  >
                    <option value="new">New</option>
                    <option value="contacted">Contacted</option>
                    <option value="interested">Interested</option>
                    <option value="closed">Closed</option>
                    <option value="spam">Spam</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
