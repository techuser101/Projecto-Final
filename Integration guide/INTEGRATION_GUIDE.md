# Component Integration Guide

## 1. BottomNavigation.tsx
**Replaces:** `src/components/BottomNavigation.tsx`

Just copy the file over — no other changes needed. The new version:
- Keeps the same props interface (`role: AppRole`)
- Uses framer-motion (already installed) for the animated glow indicator
- Uses glassmorphism via inline styles (no new CSS classes needed)
- Keeps all your existing routes and FontAwesome icons

---

## 2. StatsCards.tsx
**Place at:** `src/components/StatsCards.tsx`

### Usage in AdminDashboard.tsx

Replace the existing 4-card grid section with:

```tsx
import StatsCards, { StatItem } from "@/components/StatsCards";
import {
  faUsers,
  faStethoscope,
  faCalendarDays,
  faHeartbeat,
} from "@fortawesome/free-solid-svg-icons";

// Inside your component, build the stats array from your existing `stats` state:
const statItems: StatItem[] = [
  {
    label: "Pacientes",
    value: stats.patients,
    icon: faUsers,
    iconBg: "bg-blue-50",
    iconColor: "text-blue-600",
    trend: { value: "+5%", positive: true },
    subtitle: "Total registados",
  },
  {
    label: "Médicos",
    value: stats.doctors,
    icon: faStethoscope,
    iconBg: "bg-emerald-50",
    iconColor: "text-emerald-600",
    subtitle: "Activos na plataforma",
  },
  {
    label: "Consultas",
    value: stats.appointments,
    icon: faCalendarDays,
    iconBg: "bg-violet-50",
    iconColor: "text-violet-600",
    trend: { value: "+12%", positive: true },
    subtitle: "Total agendadas",
  },
  {
    label: "Triagens",
    value: stats.triages,
    icon: faHeartbeat,
    iconBg: "bg-rose-50",
    iconColor: "text-rose-600",
    subtitle: "Sessões de IA",
  },
];

// In your JSX, replace your existing stats grid with:
<StatsCards stats={statItems} className="mb-6" />
```

Works the same way in `PatientDashboard.tsx` and `DoctorDashboard.tsx` — just pass different stat items.

---

## 3. EditProfileDialog.tsx
**Place at:** `src/components/EditProfileDialog.tsx`

### Usage — add to any dashboard or profile page

```tsx
import EditProfileDialog from "@/components/EditProfileDialog";

// Minimal usage (default trigger button):
<EditProfileDialog onSaved={() => { /* optionally refresh profile */ }} />

// Custom trigger (e.g. the avatar in MobileLayout header):
<EditProfileDialog
  trigger={
    <button className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-slate-200">
      {profile?.avatar_url ? (
        <img src={profile.avatar_url} alt={profile?.name} className="h-full w-full object-cover" />
      ) : (
        <span className="text-xs font-semibold text-slate-600">
          {profile?.name?.charAt(0)?.toUpperCase() || "U"}
        </span>
      )}
    </button>
  }
  onSaved={() => window.location.reload()} // or trigger a profile refetch
/>
```

### Supabase requirement
The dialog saves a `bio` and `cover_url` field to the `profiles` table.
If those columns don't exist yet, add them in the Supabase SQL editor:

```sql
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS bio TEXT,
  ADD COLUMN IF NOT EXISTS cover_url TEXT;
```

The `cover_url` image is uploaded to the existing `avatars` storage bucket
(same bucket already used by `ProfilePictureUpload.tsx`).

---

## Quick checklist

- [ ] Copy `BottomNavigation.tsx` → `src/components/BottomNavigation.tsx`
- [ ] Copy `StatsCards.tsx` → `src/components/StatsCards.tsx`
- [ ] Copy `EditProfileDialog.tsx` → `src/components/EditProfileDialog.tsx`
- [ ] Run the SQL migration above in Supabase
- [ ] Wire `StatsCards` into `AdminDashboard.tsx` (and optionally other dashboards)
- [ ] Add `EditProfileDialog` to your profile/header area
- [ ] Run `npm run dev` and test
