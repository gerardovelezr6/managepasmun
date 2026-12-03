'use client';
import { resolveFlag } from '@/lib/countries';
import { useCommitteeType } from '@/lib/committeeContext';
import { CommitteeType, groupOf } from '@/lib/catalog';
import { useLang } from '@/lib/i18n';
import { nameIn } from '@/lib/catalog';

// Small flag shown before a delegation's name. What counts as "the flag" depends on the committee type
// (country flag, US state flag, none...). Renders nothing when nothing is recognised.
export function Flag({ country, flag, group, className = '' }: { country: string; flag?: string | null; group?: string | null; className?: string }) {
  const type = useCommitteeType();
  // Types such as the Senado de México show the party logo where other committees show a flag.
  if (type.flag === 'group_logo') {
    const logo = groupOf(type, group)?.logo;
    if (!logo) return null;
    // Logos are (nearly) square, so they sit in the flag's place at the same height, without a frame.
    return <img aria-hidden src={logo} alt="" className={`inline-block h-[1.15em] w-auto max-w-[1.8em] shrink-0 rounded-[3px] object-contain ${className}`} />;
  }
  const code = resolveFlag(type.flag, country, flag);
  if (!code) return null;
  if (code.startsWith('us-')) {
    // One fixed box (3:2, 1.5em x 1em, close to most state flags), whatever the flag's own proportions: it fills the box.
    return <span aria-hidden className={`inline-block h-[1em] w-[1.5em] shrink-0 overflow-hidden rounded-[2px] align-[-0.12em] ring-1 ring-black/10 ${className}`}><img src={`/flags/us/${code.slice(3)}.svg`} alt="" className="h-full w-full object-cover" /></span>;
  }
  return <span aria-hidden className={`fi fi-${code} shrink-0 rounded-[2px] align-[-0.12em] ring-1 ring-black/10 ${className}`} />;
}

// Party / side badge (colour chip with the short name, or the uploaded logo). Nothing for types without groups.
export function GroupBadge({ groupKey, type: typeProp, className = '', full = false, solid = false }: { groupKey?: string | null; type?: CommitteeType; className?: string; full?: boolean; solid?: boolean }) {
  const ctxType = useCommitteeType();
  const lang = useLang();
  const type = typeProp || ctxType;
  const g = groupOf(type, groupKey);
  if (!g) return null;
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 px-2 py-1 text-[10px] font-bold uppercase leading-none tracking-wider ${solid ? 'text-white' : ''} ${type.flag === 'country_in_text' ? 'ml-auto' : ''} ${className}`}
      // Soft tinted pill in the group's colour on light screens; solid on the dark projection screen.
      style={solid ? { background: g.color } : { background: `color-mix(in srgb, ${g.color} 12%, white)`, color: g.color, boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${g.color} 28%, white)` }}
      title={nameIn(g, lang)}
    >
      {g.logo && type.flag !== 'group_logo' && <img src={g.logo} alt="" className="h-[1.6em] w-auto max-w-[3.5em] rounded-[3px] bg-white object-contain p-[1px]" />}
      {full ? nameIn(g, lang) : g.short}
    </span>
  );
}

// "Amy Klobuchar (Minnesota)" -> name and the place in brackets, so the place can be styled separately.
export function splitEntity(text: string): { main: string; sub: string } {
  const m = text.match(/^(.*?)\s*\(([^()]+)\)\s*$/);
  return m && m[1] ? { main: m[1], sub: m[2] } : { main: text, sub: '' };
}

// The projection screen's identity block: big framed flag (or party logo), the name, the place under it and the party/side tag.
export function Identity({ country, flag, group, size = 'xl' }: { country: string; flag?: string | null; group?: string | null; size?: 'xl' | 'lg' }) {
  const { main, sub } = splitEntity(country);
  const big = size === 'xl';
  const long = main.length > 22;
  return (
    <div className="flex flex-col items-center gap-5">
      <Flag
        country={country}
        flag={flag}
        group={group}
        className={`${big ? '!text-[7.5rem]' : '!text-[5.5rem]'} !rounded-[6px] shadow-[0_10px_40px_rgba(0,0,0,0.55)] ring-1 ring-white/25`}
      />
      <div className={`${big ? (long ? 'text-6xl' : 'text-7xl') : long ? 'text-4xl' : 'text-5xl'} font-black leading-[1.05] tracking-tight`}>{main}</div>
      {sub && <div className={`${big ? 'text-3xl' : 'text-2xl'} font-semibold uppercase tracking-[0.35em] text-slate-300`}>{sub}</div>}
      <GroupBadge solid full groupKey={group} className={`${big ? '!px-6 !py-2.5 !text-2xl' : '!px-4 !py-1.5 !text-lg'} !tracking-[0.22em] !ml-0`} />
    </div>
  );
}
