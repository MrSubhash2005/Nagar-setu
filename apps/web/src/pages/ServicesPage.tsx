import React, { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useTranslation } from 'react-i18next';
import { api } from '../lib/api';

interface ReportResponse {
  totals: {
    totalComplaints: number;
    resolvedComplaints: number;
    pendingComplaints: number;
    inProgressComplaints: number;
    escalatedComplaints: number;
    avgResolutionDays: number;
  };
  byDistrict: Array<{ nameEn: string; nameHi: string; code: string; complaints: number }>;
  byStatus: Array<{ status: string; count: number }>;
}

const PIE_COLORS = ['#8957FF', '#0F766E', '#2D1B69', '#15803D', '#B91C1C', '#6366F1'];

export const ServicesPage: React.FC = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const [data, setData] = useState<ReportResponse | null>(null);

  useEffect(() => {
    api.get('/reports/public').then((r) => setData(r.data?.data)).catch(() => {});
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-10">
      <div className="text-center max-w-2xl mx-auto">
        <span className="inline-block px-3 py-1 rounded-full bg-[#0F766E]/10 text-[#0F766E] text-xs font-bold uppercase mb-2">
          {isHi ? 'सेवाएं एवं पारदर्शिता' : 'Services & Public Transparency'}
        </span>
        <h1 className="text-3xl font-extrabold">
          {isHi ? 'जिलावार सार्वजनिक शिकायत पारदर्शिता डैशबोर्ड' : 'Aggregated Public Transparency Dashboard'}
        </h1>
        <p className="text-sm opacity-75 mt-2">
          {isHi
            ? 'नागरिकों की निजता की सुरक्षा हेतु यहाँ केवल समेकित और अनाम आंकड़े दिखाए जाते हैं।'
            : 'Displays live aggregated, anonymised statistics directly from PostgreSQL without exposing any citizen contact information.'}
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: isHi ? 'कुल शिकायतें' : 'Total Complaints', val: data?.totals.totalComplaints ?? 0, color: 'text-[var(--civic-navy)]' },
          { label: isHi ? 'निस्तारित' : 'Resolved / Closed', val: data?.totals.resolvedComplaints ?? 0, color: 'text-[var(--civic-success)]' },
          { label: isHi ? 'प्रगति पर' : 'In Progress', val: data?.totals.inProgressComplaints ?? 0, color: 'text-[var(--civic-orange)]' },
          { label: isHi ? 'लंबित' : 'Pending / Assigned', val: data?.totals.pendingComplaints ?? 0, color: 'text-[var(--civic-teal)]' },
          { label: isHi ? 'औसत निस्तारण (दिन)' : 'Avg Resolution (Days)', val: data?.totals.avgResolutionDays ?? 0, color: 'text-[var(--civic-navy)]' },
        ].map((kpi) => (
          <div key={kpi.label} className="civic-card p-5 text-center">
            <div className={`font-display text-3xl font-extrabold ${kpi.color}`}>{kpi.val}</div>
            <div className="text-xs font-semibold opacity-70 mt-1">{kpi.label}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="civic-card p-5">
          <h3 className="font-extrabold text-base mb-4">
            {isHi ? '10 जिलों के अनुसार शिकायत संख्या' : 'Complaints Across 10 UP Districts'}
          </h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.byDistrict || []}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                <XAxis dataKey="code" fontSize={12} />
                <YAxis allowDecimals={false} fontSize={12} />
                <Tooltip />
                <Bar dataKey="complaints" fill="#8957FF" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="civic-card p-5">
          <h3 className="font-extrabold text-base mb-4">
            {isHi ? 'स्थिति के अनुसार वितरण' : 'Status Breakdown'}
          </h3>
          {data && data.byStatus.length > 0 ? (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={data.byStatus} dataKey="count" nameKey="status" cx="50%" cy="50%" outerRadius={95} label>
                    {data.byStatus.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-72 flex items-center justify-center text-sm opacity-65">
              {isHi
                ? 'अभी कोई शिकायत दर्ज नहीं हुई है — नई शिकायत दर्ज होने पर चार्ट स्वतः अपडेट होगा।'
                : 'No complaints submitted yet. Live charts populate automatically as real complaints are filed.'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
