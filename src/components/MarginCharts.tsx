import React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { CalculationResult, CalculatorInputs, MarginCliffPoint } from '../types';
import {
  formatCurrency,
  formatInteger,
  formatSignedCurrency,
} from '../utils/calculations';

interface MarginChartsProps {
  inputs: CalculatorInputs;
  result: CalculationResult;
}

interface CustomDotProps {
  cx?: number;
  cy?: number;
  payload?: MarginCliffPoint;
}

const CurrentMultiplierDot: React.FC<CustomDotProps> = ({ cx, cy, payload }) => {
  if (cx === undefined || cy === undefined || !payload) return null;

  if (!payload.isCurrentMultiplier) {
    return (
      <circle
        cx={cx}
        cy={cy}
        r={3}
        fill={payload.userProfit >= 0 ? '#10B981' : '#EF4444'}
        stroke="#FFFFFF"
        strokeWidth={1.5}
      />
    );
  }

  const color = payload.userProfit >= 0 ? '#3679FE' : '#E11D48';

  return (
    <g>
      <circle cx={cx} cy={cy} r={10} fill={color} fillOpacity={0.18} />
      <circle cx={cx} cy={cy} r={5.5} fill={color} stroke="#FFFFFF" strokeWidth={2} />
    </g>
  );
};

export const MarginCharts: React.FC<MarginChartsProps> = ({ inputs, result }) => {
  const {
    grossProfitPerPaid,
    blendedPaidAICost,
    freeTierSubsidyPerPaid,
    stripeFee,
    totalCOGSPerPaid,
    cliffSeries,
  } = result;

  const positiveProfit = Math.max(0, grossProfitPerPaid);
  const isUnderwater = grossProfitPerPaid < 0;

  const breakdownData = [
    {
      name: 'Per Paid User',
      netProfit: Number(positiveProfit.toFixed(2)),
      paidAI: Number(blendedPaidAICost.toFixed(2)),
      freeSubsidy: Number(freeTierSubsidyPerPaid.toFixed(2)),
      stripeFee: Number(stripeFee.toFixed(2)),
    },
  ];

  const maxStackValue = Math.max(inputs.monthlyPrice, totalCOGSPerPaid, 1);

  // Calculate gradient split offset for AreaChart (y=0 split between green & red)
  const profits = cliffSeries.map((d) => d.userProfit);
  const maxProfit = Math.max(...profits, 0);
  const minProfit = Math.min(...profits, 0);
  const zeroOffset =
    maxProfit <= 0
      ? 0
      : minProfit >= 0
        ? 1
        : maxProfit / (maxProfit - minProfit);

  const legendItems = [
    {
      label: isUnderwater ? 'Gross Loss' : 'Gross Profit',
      value: grossProfitPerPaid,
      color: isUnderwater ? '#E11D48' : '#10B981',
    },
    {
      label: 'Paid User AI Cost',
      value: blendedPaidAICost,
      color: '#3679FE',
    },
    ...(inputs.includeFreeTier
      ? [
          {
            label: 'Free Tier Subsidy',
            value: freeTierSubsidyPerPaid,
            color: '#F59E0B',
          },
        ]
      : []),
    ...(inputs.includeStripe
      ? [
          {
            label: 'Stripe Fees',
            value: stripeFee,
            color: '#94A3B8',
          },
        ]
      : []),
  ];

  const legendGridCols =
    legendItems.length === 4
      ? 'sm:grid-cols-4'
      : legendItems.length === 3
        ? 'sm:grid-cols-3'
        : 'sm:grid-cols-2';

  return (
    <div className="space-y-4">
      {/* Chart A: Revenue Breakdown per Paid User */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-2xs">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              {isUnderwater ? 'Cost vs. Price per Paid User' : 'Revenue Breakdown per Paid User'}
            </h3>
            <p className="text-xs text-slate-500">
              {isUnderwater
                ? `Loaded COGS (${formatCurrency(totalCOGSPerPaid)}) exceeds your ${formatCurrency(inputs.monthlyPrice, 0)}/mo price — everything right of the dashed line is direct loss`
                : `How every ${formatCurrency(inputs.monthlyPrice, 0)} subscription splits across gross profit and direct costs`}
            </p>
          </div>
          {isUnderwater && (
            <span className="text-xs font-semibold text-rose-600 tabular-nums">
              Deficit: COGS exceeds price by {formatCurrency(Math.abs(grossProfitPerPaid))}
            </span>
          )}
        </div>

        <div className="h-[120px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={breakdownData}
              layout="vertical"
              margin={{ top: 24, right: 16, left: 0, bottom: 8 }}
              barSize={34}
            >
              <XAxis
                type="number"
                domain={[0, Math.ceil(maxStackValue * 1.05)]}
                tickFormatter={(v) => `$${v}`}
                tick={{ fontSize: 11, fill: '#64748B' }}
                axisLine={{ stroke: '#E2E8F0' }}
                tickLine={false}
              />
              <YAxis type="category" dataKey="name" hide />
              <Tooltip
                cursor={{ fill: 'rgba(241, 245, 249, 0.5)' }}
                content={({ active, payload }) => {
                  if (!active || !payload || payload.length === 0) return null;
                  return (
                    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs shadow-lg">
                      <p className="mb-1.5 font-semibold text-slate-900 tabular-nums">
                        Monthly Price: {formatCurrency(inputs.monthlyPrice)}
                      </p>
                      <div className="space-y-1 tabular-nums">
                        {legendItems.map((item) => (
                          <div
                            key={item.label}
                            className="flex items-center justify-between gap-4"
                          >
                            <span className="flex items-center gap-1.5 text-slate-600">
                              <span
                                className="inline-block h-2 w-2 rounded-full"
                                style={{ backgroundColor: item.color }}
                              />
                              {item.label}
                            </span>
                            <span
                              className={`font-semibold ${
                                item.value < 0 ? 'text-rose-600' : 'text-slate-900'
                              }`}
                            >
                              {formatCurrency(item.value)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                }}
              />
              {positiveProfit > 0 && (
                <Bar
                  dataKey="netProfit"
                  stackId="a"
                  fill="#10B981"
                  name="Gross Profit"
                  radius={[6, 0, 0, 6]}
                />
              )}
              <Bar
                dataKey="paidAI"
                stackId="a"
                fill="#3679FE"
                name="Paid User AI Cost"
                radius={positiveProfit > 0 ? [0, 0, 0, 0] : [6, 0, 0, 6]}
              />
              {inputs.includeFreeTier && (
                <Bar
                  dataKey="freeSubsidy"
                  stackId="a"
                  fill="#F59E0B"
                  name="Free Tier Subsidy"
                  radius={!inputs.includeStripe ? [0, 6, 6, 0] : [0, 0, 0, 0]}
                />
              )}
              {inputs.includeStripe && (
                <Bar
                  dataKey="stripeFee"
                  stackId="a"
                  fill="#94A3B8"
                  name="Stripe Fees"
                  radius={[0, 6, 6, 0]}
                />
              )}
              {isUnderwater && (
                <ReferenceLine
                  x={inputs.monthlyPrice}
                  stroke="#0F172A"
                  strokeDasharray="4 3"
                  strokeWidth={1.5}
                  label={{
                    value: `Price $${inputs.monthlyPrice}`,
                    position: 'top',
                    fill: '#0F172A',
                    fontSize: 11,
                    fontWeight: 600,
                  }}
                />
              )}
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Clean tabular legend */}
        <div className={`mt-2 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 ${legendGridCols}`}>
          {legendItems.map((item) => {
            const pctOfRev =
              inputs.monthlyPrice > 0 ? (item.value / inputs.monthlyPrice) * 100 : 0;
            return (
              <div key={item.label} className="space-y-0.5">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="truncate">{item.label}</span>
                </div>
                <div className="flex items-baseline gap-1.5 pl-3.5 tabular-nums">
                  <span
                    className={`text-xs font-semibold ${
                      item.value < 0 ? 'text-rose-600' : 'text-slate-900'
                    }`}
                  >
                    {formatCurrency(item.value)}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    ({pctOfRev.toFixed(0)}%)
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Chart B: Power-User Margin Cliff */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-2xs">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Power-User Margin Cliff
            </h3>
            <p className="text-xs text-slate-500">
              Individual paid seat gross profit as monthly usage scales from 1x to{' '}
              {cliffSeries[cliffSeries.length - 1]?.multiplier ?? 12}x typical usage
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-slate-600 tabular-nums">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                result.powerUserProfit >= 0 ? 'bg-[#3679FE]' : 'bg-rose-600'
              }`}
            />
            <span>
              {inputs.includePowerUsers ? (
                <>
                  Current Power User:{' '}
                  <strong className="font-semibold text-slate-900">
                    {inputs.powerUserMultiplier}x
                  </strong>
                </>
              ) : (
                <>
                  Typical User: <strong className="font-semibold text-slate-900">1x</strong>
                </>
              )}{' '}
              (
              <span
                className={
                  result.powerUserProfit >= 0
                    ? 'font-semibold text-emerald-600'
                    : 'font-semibold text-rose-600'
                }
              >
                {formatSignedCurrency(result.powerUserProfit)}
              </span>
              )
            </span>
          </div>
        </div>

        <div className="h-[250px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={cliffSeries}
              margin={{ top: 14, right: 20, left: 4, bottom: 6 }}
            >
              <defs>
                <linearGradient id="marginCliffFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset={0} stopColor="#10B981" stopOpacity={0.22} />
                  <stop offset={zeroOffset} stopColor="#10B981" stopOpacity={0.04} />
                  <stop offset={zeroOffset} stopColor="#EF4444" stopOpacity={0.08} />
                  <stop offset={1} stopColor="#EF4444" stopOpacity={0.26} />
                </linearGradient>
                <linearGradient id="marginCliffStroke" x1="0" y1="0" x2="0" y2="1">
                  <stop offset={0} stopColor="#10B981" stopOpacity={1} />
                  <stop offset={zeroOffset} stopColor="#10B981" stopOpacity={1} />
                  <stop offset={zeroOffset} stopColor="#E11D48" stopOpacity={1} />
                  <stop offset={1} stopColor="#E11D48" stopOpacity={1} />
                </linearGradient>
              </defs>

              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: '#64748B' }}
                axisLine={{ stroke: '#E2E8F0' }}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(val) => `${val < 0 ? '-' : ''}$${Math.abs(val)}`}
                tick={{ fontSize: 11, fill: '#64748B' }}
                axisLine={false}
                tickLine={false}
                width={52}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload || payload.length === 0) return null;
                  const point = payload[0].payload as MarginCliffPoint;
                  const reqs = inputs.paidReqsPerMonth * point.multiplier;
                  return (
                    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs shadow-lg tabular-nums">
                      <div className="mb-1 flex items-center justify-between gap-4">
                        <span className="font-semibold text-slate-900">
                          {point.multiplier}x Usage ({formatInteger(reqs)} reqs/mo)
                        </span>
                        {point.isCurrentMultiplier && (
                          <span className="rounded bg-[#3679FE]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#3679FE]">
                            Your Setting
                          </span>
                        )}
                      </div>
                      <div className="space-y-0.5 text-slate-600">
                        <div className="flex justify-between gap-4">
                          <span>Revenue:</span>
                          <span className="font-medium text-slate-900">
                            {formatCurrency(inputs.monthlyPrice)}
                          </span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span>
                            {inputs.includeStripe ? 'User AI + Stripe Fee:' : 'User AI Cost:'}
                          </span>
                          <span className="font-medium text-slate-900">
                            {formatCurrency(point.userCost)}
                          </span>
                        </div>
                        <div className="mt-1 flex justify-between gap-4 border-t border-slate-100 pt-1">
                          <span className="font-medium text-slate-700">User Gross Profit:</span>
                          <span
                            className={`font-bold ${
                              point.userProfit >= 0 ? 'text-emerald-600' : 'text-rose-600'
                            }`}
                          >
                            {formatSignedCurrency(point.userProfit)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                }}
              />
              <ReferenceLine
                y={0}
                stroke="#EF4444"
                strokeDasharray="5 4"
                strokeWidth={1.5}
                label={{
                  value: 'Break-Even ($0)',
                  position: 'insideBottomRight',
                  dy: -4,
                  fill: '#DC2626',
                  fontSize: 11,
                  fontWeight: 600,
                }}
              />
              <Area
                type="monotone"
                dataKey="userProfit"
                stroke="url(#marginCliffStroke)"
                strokeWidth={2.5}
                fill="url(#marginCliffFill)"
                dot={<CurrentMultiplierDot />}
                activeDot={{ r: 6, strokeWidth: 2, stroke: '#FFFFFF', fill: '#3679FE' }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
};
