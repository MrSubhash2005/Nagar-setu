import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, ImagePlus, Landmark, Plus, Trash2, Users } from 'lucide-react';
import { api, extractErrorMessage } from '../../lib/api';
import { useToast } from '../../contexts/ToastContext';

interface DistrictOpt {
  id: string;
  code: string;
  nameEn: string;
}

export const AdminDirectoryPanel: React.FC<{ districts: DistrictOpt[] }> = ({ districts }) => {
  const { toast } = useToast();
  const [selectedDistrictId, setSelectedDistrictId] = useState(districts[0]?.id || '');
  const [officers, setOfficers] = useState<any[]>([]);
  const [tourismPlaces, setTourismPlaces] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);

  const [newOfficer, setNewOfficer] = useState({
    fullName: '',
    designation: '',
    designationHi: '',
    recordCategory: 'ADMINISTRATIVE',
    constituency: '',
    departmentId: '',
    officialEmail: '',
    officialPhone: '',
    officeAddress: '',
    sourceUrl: 'https://up.gov.in',
    verificationStatus: 'VERIFIED',
  });

  const [newPlace, setNewPlace] = useState({
    nameEn: '',
    nameHi: '',
    category: 'Monuments & Heritage',
    descriptionEn: '',
    descriptionHi: '',
    address: '',
    officialSourceUrl: 'https://upstdc.co.in',
  });

  useEffect(() => {
    if (!selectedDistrictId && districts[0]?.id) {
      setSelectedDistrictId(districts[0].id);
    }
  }, [districts, selectedDistrictId]);

  const loadDirectory = useCallback(async () => {
    if (!selectedDistrictId) return;
    try {
      const [off, tp, depts] = await Promise.all([
        api.get(`/officers?districtId=${selectedDistrictId}`),
        api.get(`/tourism?districtId=${selectedDistrictId}`),
        api.get(`/departments?districtId=${selectedDistrictId}`),
      ]);
      setOfficers(off.data?.data || []);
      setTourismPlaces(tp.data?.data || []);
      setDepartments(depts.data?.data || []);
    } catch {}
  }, [selectedDistrictId]);

  useEffect(() => {
    loadDirectory();
  }, [loadDirectory]);

  const addOfficer = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/officers', {
        districtId: selectedDistrictId,
        ...newOfficer,
        officialEmail: newOfficer.officialEmail || null,
        departmentId: newOfficer.departmentId || null,
      });
      toast('success', 'Official / Representative Record Added');
      setNewOfficer((o) => ({ ...o, fullName: '', designation: '', designationHi: '', constituency: '' }));
      loadDirectory();
    } catch (err) {
      toast('error', 'Failed', extractErrorMessage(err));
    }
  };

  const toggleVerifyOfficer = async (off: any) => {
    const next = off.verificationStatus === 'VERIFIED' ? 'VERIFICATION_REQUIRED' : 'VERIFIED';
    try {
      await api.patch(`/officers/${off.id}`, { verificationStatus: next });
      toast('success', `Marked ${next}`);
      loadDirectory();
    } catch (err) {
      toast('error', 'Update Failed', extractErrorMessage(err));
    }
  };

  const addTourismPlace = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/tourism', { districtId: selectedDistrictId, ...newPlace });
      toast('success', 'Tourism Place Added');
      setNewPlace((p) => ({ ...p, nameEn: '', nameHi: '', descriptionEn: '', descriptionHi: '', address: '' }));
      loadDirectory();
    } catch (err) {
      toast('error', 'Failed', extractErrorMessage(err));
    }
  };

  const deletePlace = async (id: string) => {
    try {
      await api.delete(`/tourism/${id}`);
      toast('info', 'Tourism entry removed');
      loadDirectory();
    } catch (err) {
      toast('error', 'Delete Failed', extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="civic-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="font-extrabold text-base text-[var(--civic-navy)]">
          Official Directory (Officials &amp; MPs / MLAs) + Know Your City Content
        </div>
        <select
          value={selectedDistrictId}
          onChange={(e) => setSelectedDistrictId(e.target.value)}
          className="civic-input !w-64 text-xs"
        >
          {districts.map((d) => (
            <option key={d.id} value={d.id}>{d.nameEn} ({d.code})</option>
          ))}
        </select>
      </div>

      {/* Add / Update Officials & Elected Representatives */}
      <div className="civic-card p-6 space-y-4">
        <h3 className="font-extrabold text-base flex items-center gap-2 text-[var(--civic-navy)]">
          <Users className="w-4 h-4 text-[var(--civic-primary)]" />
          <span>Public Officials &amp; Elected Representatives ({officers.length})</span>
        </h3>
        <form onSubmit={addOfficer} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          <select
            value={newOfficer.recordCategory}
            onChange={(e) => setNewOfficer((o) => ({ ...o, recordCategory: e.target.value }))}
            className="civic-input text-xs"
          >
            <option value="ADMINISTRATIVE">Administrative Official (DM/CDO/SSP/SDM)</option>
            <option value="DEPARTMENT_HEAD">Department Head / Municipal Comm.</option>
            <option value="ELECTED_MP">Member of Parliament (MP)</option>
            <option value="ELECTED_MLA">Member of Legislative Assembly (MLA)</option>
          </select>
          <input
            type="text"
            placeholder="Official / Representative Name (or blank if unverified)"
            value={newOfficer.fullName}
            onChange={(e) => setNewOfficer((o) => ({ ...o, fullName: e.target.value }))}
            className="civic-input text-xs"
          />
          <input
            type="text"
            required
            placeholder="Designation * (e.g. District Magistrate / MP)"
            value={newOfficer.designation}
            onChange={(e) => setNewOfficer((o) => ({ ...o, designation: e.target.value }))}
            className="civic-input text-xs"
          />
          <input
            type="text"
            placeholder="Constituency (for MP / MLA)"
            value={newOfficer.constituency}
            onChange={(e) => setNewOfficer((o) => ({ ...o, constituency: e.target.value }))}
            className="civic-input text-xs"
          />
          <select
            value={newOfficer.departmentId}
            onChange={(e) => setNewOfficer((o) => ({ ...o, departmentId: e.target.value }))}
            className="civic-input text-xs"
          >
            <option value="">General / District Collectorate</option>
            {departments.map((dp) => (
              <option key={dp.id} value={dp.id}>{dp.nameEn}</option>
            ))}
          </select>
          <input
            type="url"
            required
            placeholder="Official Source URL *"
            value={newOfficer.sourceUrl}
            onChange={(e) => setNewOfficer((o) => ({ ...o, sourceUrl: e.target.value }))}
            className="civic-input text-xs"
          />
          <input
            type="email"
            placeholder="Official Public Email"
            value={newOfficer.officialEmail}
            onChange={(e) => setNewOfficer((o) => ({ ...o, officialEmail: e.target.value }))}
            className="civic-input text-xs"
          />
          <input
            type="text"
            placeholder="Public Office Phone"
            value={newOfficer.officialPhone}
            onChange={(e) => setNewOfficer((o) => ({ ...o, officialPhone: e.target.value }))}
            className="civic-input text-xs"
          />
          <button type="submit" className="px-4 py-2 rounded-lg btn-civic-primary text-xs inline-flex items-center justify-center gap-1">
            <Plus className="w-3.5 h-3.5" /> Add Directory Entry
          </button>
        </form>

        <div className="space-y-2 max-h-72 overflow-y-auto text-xs">
          {officers.map((off) => (
            <div key={off.id} className="p-3 rounded-xl border border-[var(--civic-border)] flex flex-wrap justify-between items-center gap-2">
              <div>
                <div className="font-bold">
                  {off.fullName || 'Name Pending Verification'} · <span className="text-[var(--civic-primary)]">{off.designation}</span>
                </div>
                <div className="opacity-70">
                  {off.recordCategory} {off.constituency ? `· ${off.constituency}` : ''} · {off.officialEmail || off.officialPhone || 'Official Portal Only'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => toggleVerifyOfficer(off)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                  off.verificationStatus === 'VERIFIED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                }`}
              >
                <CheckCircle2 className="w-3 h-3" /> {off.verificationStatus}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Tourism Places Manager */}
      <div className="civic-card p-6 space-y-4">
        <h3 className="font-extrabold text-base flex items-center gap-2 text-[var(--civic-navy)]">
          <Landmark className="w-4 h-4 text-[var(--civic-teal)]" />
          <span>Know Your City — Heritage &amp; Tourism Manager ({tourismPlaces.length})</span>
        </h3>
        <form onSubmit={addTourismPlace} className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          <input type="text" required placeholder="Place Name (EN) *" value={newPlace.nameEn} onChange={(e) => setNewPlace((p) => ({ ...p, nameEn: e.target.value }))} className="civic-input text-xs" />
          <input type="text" required placeholder="Place Name (HI) *" value={newPlace.nameHi} onChange={(e) => setNewPlace((p) => ({ ...p, nameHi: e.target.value }))} className="civic-input text-xs" />
          <input type="text" required placeholder="Category *" value={newPlace.category} onChange={(e) => setNewPlace((p) => ({ ...p, category: e.target.value }))} className="civic-input text-xs" />
          <input type="url" required placeholder="Official Source URL *" value={newPlace.officialSourceUrl} onChange={(e) => setNewPlace((p) => ({ ...p, officialSourceUrl: e.target.value }))} className="civic-input text-xs" />
          <input type="text" required placeholder="Description (EN) *" value={newPlace.descriptionEn} onChange={(e) => setNewPlace((p) => ({ ...p, descriptionEn: e.target.value }))} className="civic-input text-xs" />
          <input type="text" required placeholder="Description (HI) *" value={newPlace.descriptionHi} onChange={(e) => setNewPlace((p) => ({ ...p, descriptionHi: e.target.value }))} className="civic-input text-xs" />
          <input type="text" placeholder="Address" value={newPlace.address} onChange={(e) => setNewPlace((p) => ({ ...p, address: e.target.value }))} className="civic-input text-xs" />
          <button type="submit" className="px-4 py-2 rounded-lg bg-[var(--civic-teal)] text-white font-bold text-xs inline-flex items-center justify-center gap-1">
            <ImagePlus className="w-3.5 h-3.5" /> Add Tourism Place
          </button>
        </form>

        <div className="space-y-2 max-h-64 overflow-y-auto text-xs">
          {tourismPlaces.map((tp) => (
            <div key={tp.id} className="p-3 rounded-xl border border-[var(--civic-border)] flex items-center justify-between gap-2">
              <div>
                <div className="font-bold">{tp.nameEn} ({tp.category})</div>
                <div className="opacity-70">{tp.images?.length || 0} verified image(s) · {tp.address || 'District Landmark'}</div>
              </div>
              <button type="button" onClick={() => deletePlace(tp.id)} className="p-1.5 text-red-600 hover:bg-red-50 rounded">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
