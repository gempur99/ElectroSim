import type { ComponentDef, ComponentInstance, ComponentRuntimeState } from '../../model/types';

interface SymbolProps {
  def: ComponentDef;
  instance: ComponentInstance;
  runtime?: ComponentRuntimeState;
}

const LAMP_COLORS: Record<string, { on: string; glow: string }> = {
  green: { on: '#10b981', glow: '#6ee7b7' },
  red: { on: '#ef4444', glow: '#fca5a5' },
  amber: { on: '#f59e0b', glow: '#fcd34d' },
  blue: { on: '#0ea5e9', glow: '#7dd3fc' },
};

function renderIsoArrow(
  key: string,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  strokeWidth: number,
) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const headLen = 5.5;
  const headHalfW = 2.6;
  const bx = x2 - ux * headLen;
  const by = y2 - uy * headLen;
  const px = -uy * headHalfW;
  const py = ux * headHalfW;
  return (
    <g key={key}>
      <line x1={x1} y1={y1} x2={bx} y2={by} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
      <polygon
        points={`${x2},${y2} ${bx + px},${by + py} ${bx - px},${by - py}`}
        fill={color}
      />
    </g>
  );
}

function renderIsoPlug(
  key: string,
  x: number,
  y: number,
  dir: 'up' | 'down',
  color: string,
  strokeWidth: number,
) {
  const yEnd = dir === 'up' ? y - 8 : y + 8;
  return (
    <g key={key}>
      <line x1={x} y1={y} x2={x} y2={yEnd} stroke={color} strokeWidth={strokeWidth} />
      <line x1={x - 3.5} y1={yEnd} x2={x + 3.5} y2={yEnd} stroke={color} strokeWidth={strokeWidth} />
    </g>
  );
}

export function ComponentSymbol({ def, instance, runtime }: SymbolProps) {
  const w = def.width;
  const h = def.height;
  const energized = runtime?.energized ?? false;
  const active = runtime?.active ?? false;
  const closed = runtime?.closed ?? false;
  const tripped = runtime?.tripped ?? false;
  const faulted = runtime?.faulted ?? false;

  const strokeMain = faulted ? '#dc2626' : energized ? '#d97706' : '#0f172a';

  // Render port lead stubs from port coordinates inward
  const renderPortStubs = () =>
    def.ports.map((p) => {
      let x2 = p.x;
      let y2 = p.y;
      if (p.y === 0) y2 = 12;
      else if (p.y === h) y2 = h - 12;
      else if (p.x === 0) x2 = 12;
      else if (p.x === w) x2 = w - 12;
      return (
        <line
          key={`stub_${p.id}`}
          x1={p.x}
          y1={p.y}
          x2={x2}
          y2={y2}
          stroke={p.domain === 'pneumatic' ? '#0284c7' : '#334155'}
          strokeWidth={p.domain === 'pneumatic' ? 2.2 : 1.8}
        />
      );
    });

  const renderBody = () => {
    switch (instance.type) {
      case 'dc_source': {
        const v = Number(instance.params.voltage ?? 24);
        return (
          <g>
            <rect x={8} y={14} width={w - 16} height={h - 26} rx={4} fill="#ffffff" stroke={strokeMain} strokeWidth={1.8} />
            <line x1={20} y1={34} x2={60} y2={34} stroke="#dc2626" strokeWidth={2.5} />
            <line x1={28} y1={44} x2={52} y2={44} stroke="#2563eb" strokeWidth={3.5} />
            <text x={w / 2} y={27} textAnchor="middle" fontSize={10} fontWeight={600} fill="#0f172a" fontFamily="var(--font-mono)">
              {v}V DC
            </text>
          </g>
        );
      }

      case 'ac_1ph_source': {
        const v = Number(instance.params.voltage ?? 230);
        return (
          <g>
            <rect x={8} y={14} width={w - 16} height={h - 26} rx={4} fill="#ffffff" stroke={strokeMain} strokeWidth={1.8} />
            <path d="M 38 42 Q 48 28 58 42 T 78 42" fill="none" stroke="#dc2626" strokeWidth={2} />
            <text x={w / 2} y={27} textAnchor="middle" fontSize={10} fontWeight={600} fill="#0f172a" fontFamily="var(--font-mono)">
              {v}V ~ 1Ph
            </text>
          </g>
        );
      }

      case 'ac_3ph_source': {
        const v = Number(instance.params.voltage ?? 400);
        return (
          <g>
            <rect x={8} y={14} width={w - 16} height={h - 26} rx={4} fill="#ffffff" stroke={strokeMain} strokeWidth={1.8} />
            <path d="M 55 44 Q 65 30 75 44 T 95 44" fill="none" stroke="#dc2626" strokeWidth={2} />
            <text x={w / 2} y={27} textAnchor="middle" fontSize={10} fontWeight={600} fill="#0f172a" fontFamily="var(--font-mono)">
              3~ {v}V 50Hz
            </text>
          </g>
        );
      }

      case 'terminal_junction':
        return (
          <g>
            <line x1={0} y1={20} x2={40} y2={20} stroke="#334155" strokeWidth={1.8} />
            <line x1={20} y1={0} x2={20} y2={40} stroke="#334155" strokeWidth={1.8} />
            <circle cx={20} cy={20} r={5} fill="#0f172a" />
          </g>
        );

      case 'ground_pe':
        return (
          <g>
            <line x1={20} y1={12} x2={20} y2={22} stroke="#059669" strokeWidth={2} />
            <line x1={6} y1={22} x2={34} y2={22} stroke="#059669" strokeWidth={2.2} />
            <line x1={11} y1={28} x2={29} y2={28} stroke="#059669" strokeWidth={2.2} />
            <line x1={15} y1={34} x2={25} y2={34} stroke="#059669" strokeWidth={2.2} />
          </g>
        );

      case 'mcb_1p':
      case 'mcb_3p': {
        const poles = instance.type === 'mcb_3p' ? [20, 60, 100] : [20];
        const isClosed = closed && !tripped;
        return (
          <g>
            <rect x={6} y={12} width={w - 12} height={h - 24} rx={4} fill={tripped ? '#fef2f2' : '#ffffff'} stroke={tripped ? '#dc2626' : strokeMain} strokeWidth={1.6} />
            {poles.map((px, i) => (
              <g key={i}>
                <line x1={px} y1={12} x2={px} y2={26} stroke="#0f172a" strokeWidth={1.8} />
                <line x1={px} y1={54} x2={px} y2={68} stroke="#0f172a" strokeWidth={1.8} />
                <line
                  x1={px}
                  y1={54}
                  x2={isClosed ? px : px - 10}
                  y2={isClosed ? 26 : 27}
                  stroke={tripped ? '#dc2626' : '#0f172a'}
                  strokeWidth={2}
                />
                <path d={`M ${px - 4} 22 L ${px + 4} 30`} stroke="#64748b" strokeWidth={1.2} />
              </g>
            ))}
            {poles.length > 1 && (
              <line x1={20} y1={40} x2={100} y2={40} stroke="#94a3b8" strokeDasharray="3 2" strokeWidth={1.2} />
            )}
            {tripped && (
              <text x={w / 2} y={h / 2 + 4} textAnchor="middle" fontSize={9} fontWeight={700} fill="#dc2626" fontFamily="var(--font-mono)">
                TRIP
              </text>
            )}
          </g>
        );
      }

      case 'tor_relay': {
        const poles = [20, 60, 100];
        const ncClosed = !tripped;
        return (
          <g>
            <rect x={6} y={12} width={w - 14} height={h - 24} rx={4} fill={tripped ? '#fef2f2' : '#ffffff'} stroke={tripped ? '#dc2626' : strokeMain} strokeWidth={1.6} />
            {poles.map((px, i) => (
              <path
                key={i}
                d={`M ${px} 12 L ${px} 28 L ${px + 6} 33 L ${px - 6} 39 L ${px} 44 L ${px} 68`}
                fill="none"
                stroke="#0f172a"
                strokeWidth={1.8}
              />
            ))}
            {/* Aux 95-96 IEC NC */}
            <line x1={140} y1={12} x2={140} y2={26} stroke="#0f172a" strokeWidth={1.6} />
            <line x1={140} y1={26} x2={148} y2={26} stroke="#0f172a" strokeWidth={1.6} />
            <line x1={140} y1={54} x2={140} y2={68} stroke="#0f172a" strokeWidth={1.6} />
            <line
              x1={140}
              y1={54}
              x2={ncClosed ? 146 : 152}
              y2={ncClosed ? 24 : 30}
              stroke={tripped ? '#dc2626' : '#0f172a'}
              strokeWidth={1.8}
            />
            <text x={132} y={44} textAnchor="end" fontSize={8} fill="#64748b" fontFamily="var(--font-mono)">
              {tripped ? 'TRIP' : 'TOR'}
            </text>
          </g>
        );
      }

      case 'e_stop': {
        const isClosed = closed;
        const cStroke = faulted ? '#dc2626' : isClosed ? '#b91c1c' : '#64748b';
        return (
          <g>
            <rect x={0} y={8} width={w} height={h - 16} fill="transparent" />
            {/* Mushroom cap on left */}
            <g transform={isClosed ? undefined : 'translate(3, 0)'}>
              <path d="M 18 30 A 9 10 0 0 0 18 50 Z" fill="#dc2626" />
              <line x1={18} y1={40} x2={44} y2={40} stroke="#dc2626" strokeWidth={1.6} strokeDasharray="3 2" />
            </g>
            {/* IEC NC contact at x = 40 */}
            <line x1={40} y1={12} x2={40} y2={26} stroke={cStroke} strokeWidth={1.8} />
            <line x1={40} y1={26} x2={50} y2={26} stroke={cStroke} strokeWidth={1.8} />
            <line x1={40} y1={54} x2={40} y2={68} stroke={cStroke} strokeWidth={1.8} />
            <line
              x1={40}
              y1={54}
              x2={isClosed ? 48 : 54}
              y2={isClosed ? 24 : 30}
              stroke={cStroke}
              strokeWidth={2}
            />
          </g>
        );
      }

      case 'push_button_nc': {
        // PB Stop: IEC NC contact (11-12) with left C-cap pushbutton actuator
        const pressed = closed;
        const ncClosed = !pressed;
        const cStroke = faulted ? '#dc2626' : pressed ? '#d97706' : '#0f172a';
        return (
          <g>
            <rect x={0} y={8} width={w} height={h - 16} fill="transparent" />
            <g transform={pressed ? 'translate(3, 0)' : undefined}>
              <path
                d="M 16 32 L 10 32 L 10 48 L 16 48"
                fill="none"
                stroke={cStroke}
                strokeWidth={1.8}
                strokeLinecap="square"
              />
              <line
                x1={10}
                y1={40}
                x2={ncClosed ? 44 : 45}
                y2={40}
                stroke={cStroke}
                strokeWidth={1.4}
                strokeDasharray="3 2"
              />
            </g>
            {/* IEC NC contact at x = 40 */}
            <line x1={40} y1={12} x2={40} y2={26} stroke={cStroke} strokeWidth={1.8} />
            <line x1={40} y1={26} x2={50} y2={26} stroke={cStroke} strokeWidth={1.8} />
            <line x1={40} y1={54} x2={40} y2={68} stroke={cStroke} strokeWidth={1.8} />
            <line
              x1={40}
              y1={54}
              x2={ncClosed ? 48 : 54}
              y2={ncClosed ? 24 : 30}
              stroke={cStroke}
              strokeWidth={2}
            />
          </g>
        );
      }

      case 'push_button_no': {
        // PB Start: IEC NO contact (13-14) with left C-cap pushbutton actuator
        const pressed = closed;
        const cStroke = faulted ? '#dc2626' : pressed ? '#d97706' : '#0f172a';
        return (
          <g>
            <rect x={0} y={8} width={w} height={h - 16} fill="transparent" />
            <g transform={pressed ? 'translate(3, 0)' : undefined}>
              <path
                d="M 16 32 L 10 32 L 10 48 L 16 48"
                fill="none"
                stroke={cStroke}
                strokeWidth={1.8}
                strokeLinecap="square"
              />
              <line
                x1={10}
                y1={40}
                x2={pressed ? 37 : 35}
                y2={40}
                stroke={cStroke}
                strokeWidth={1.4}
                strokeDasharray="3 2"
              />
            </g>
            {/* IEC NO contact at x = 40 */}
            <line x1={40} y1={12} x2={40} y2={26} stroke={cStroke} strokeWidth={1.8} />
            <line x1={40} y1={54} x2={40} y2={68} stroke={cStroke} strokeWidth={1.8} />
            <line
              x1={40}
              y1={54}
              x2={pressed ? 40 : 30}
              y2={pressed ? 26 : 27}
              stroke={cStroke}
              strokeWidth={2}
            />
          </g>
        );
      }

      case 'toggle_switch': {
        const isClosed = closed;
        const cStroke = faulted ? '#dc2626' : isClosed ? '#d97706' : '#0f172a';
        return (
          <g>
            <rect x={0} y={8} width={w} height={h - 16} fill="transparent" />
            {/* Maintained lever actuator on left */}
            <path
              d="M 12 34 L 18 40 L 12 46"
              fill="none"
              stroke={cStroke}
              strokeWidth={1.8}
            />
            <line x1={18} y1={40} x2={isClosed ? 40 : 35} y2={40} stroke={cStroke} strokeWidth={1.4} strokeDasharray="3 2" />
            {/* IEC NO contact at x = 40 */}
            <line x1={40} y1={12} x2={40} y2={26} stroke={cStroke} strokeWidth={1.8} />
            <line x1={40} y1={54} x2={40} y2={68} stroke={cStroke} strokeWidth={1.8} />
            <line
              x1={40}
              y1={54}
              x2={isClosed ? 40 : 30}
              y2={isClosed ? 26 : 27}
              stroke={cStroke}
              strokeWidth={2}
            />
          </g>
        );
      }

      case 'limit_switch_no':
      case 'limit_switch_nc':
      case 'reed_sensor': {
        const isNc = instance.type === 'limit_switch_nc';
        const triggered = closed;
        const physicallyClosed = isNc ? !triggered : triggered;
        const cStroke = faulted ? '#dc2626' : triggered ? '#059669' : '#0f172a';
        return (
          <g>
            <rect x={0} y={8} width={w} height={h - 16} fill="transparent" />
            {/* Roller or magnetic reed actuator on left */}
            {instance.type === 'reed_sensor' ? (
              <rect x={10} y={32} width={12} height={16} rx={2} fill="none" stroke="#0284c7" strokeWidth={1.6} />
            ) : (
              <circle cx={15} cy={40} r={5} fill={triggered ? '#10b981' : '#ffffff'} stroke={cStroke} strokeWidth={1.6} />
            )}
            <line x1={22} y1={40} x2={40} y2={40} stroke={cStroke} strokeWidth={1.3} strokeDasharray="3 2" />
            <line x1={40} y1={12} x2={40} y2={26} stroke={cStroke} strokeWidth={1.8} />
            <line x1={40} y1={54} x2={40} y2={68} stroke={cStroke} strokeWidth={1.8} />
            {isNc ? (
              <>
                <line x1={40} y1={26} x2={50} y2={26} stroke={cStroke} strokeWidth={1.8} />
                <line
                  x1={40}
                  y1={54}
                  x2={physicallyClosed ? 48 : 54}
                  y2={physicallyClosed ? 24 : 30}
                  stroke={cStroke}
                  strokeWidth={2}
                />
              </>
            ) : (
              <line
                x1={40}
                y1={54}
                x2={physicallyClosed ? 40 : 30}
                y2={physicallyClosed ? 26 : 27}
                stroke={cStroke}
                strokeWidth={2}
              />
            )}
          </g>
        );
      }

      case 'contact_no': {
        // Standalone IEC NO Contact (13-14)
        const isClosed = active;
        const cStroke = faulted ? '#dc2626' : isClosed ? '#d97706' : '#0f172a';
        return (
          <g>
            <rect x={4} y={8} width={w - 8} height={h - 16} fill="transparent" />
            <line x1={20} y1={12} x2={20} y2={26} stroke={cStroke} strokeWidth={1.8} />
            <line x1={20} y1={54} x2={20} y2={68} stroke={cStroke} strokeWidth={1.8} />
            <line
              x1={20}
              y1={54}
              x2={isClosed ? 20 : 10}
              y2={isClosed ? 26 : 27}
              stroke={cStroke}
              strokeWidth={2}
            />
          </g>
        );
      }

      case 'contact_nc': {
        // Standalone IEC NC Contact (11-12)
        const physicallyClosed = !active;
        const cStroke = faulted ? '#dc2626' : active ? '#d97706' : '#0f172a';
        return (
          <g>
            <rect x={4} y={8} width={w - 8} height={h - 16} fill="transparent" />
            <line x1={20} y1={12} x2={20} y2={26} stroke={cStroke} strokeWidth={1.8} />
            <line x1={20} y1={26} x2={30} y2={26} stroke={cStroke} strokeWidth={1.8} />
            <line x1={20} y1={54} x2={20} y2={68} stroke={cStroke} strokeWidth={1.8} />
            <line
              x1={20}
              y1={54}
              x2={physicallyClosed ? 28 : 34}
              y2={physicallyClosed ? 24 : 30}
              stroke={cStroke}
              strokeWidth={2}
            />
          </g>
        );
      }

      case 'proximity_pnp':
        return (
          <g>
            <rect x={8} y={12} width={w - 16} height={h - 24} rx={4} fill={active ? '#ecfdf5' : '#ffffff'} stroke={active ? '#059669' : strokeMain} strokeWidth={1.6} />
            <polygon points="40,22 58,40 40,58 22,40" fill="none" stroke={active ? '#059669' : '#334155'} strokeWidth={1.6} />
            <text x={40} y={43} textAnchor="middle" fontSize={8} fontWeight={600} fill="#0f172a" fontFamily="var(--font-mono)">
              PNP
            </text>
          </g>
        );

      case 'pressure_switch':
        return (
          <g>
            <rect x={8} y={12} width={w - 16} height={h - 24} rx={4} fill={active ? '#e0f2fe' : '#ffffff'} stroke={active ? '#0284c7' : strokeMain} strokeWidth={1.6} />
            {/* NO 13-14 at x=20 */}
            <line x1={20} y1={12} x2={20} y2={26} stroke="#0f172a" strokeWidth={1.6} />
            <line x1={20} y1={54} x2={20} y2={68} stroke="#0f172a" strokeWidth={1.6} />
            <line x1={20} y1={54} x2={active ? 20 : 12} y2={active ? 26 : 27} stroke={active ? '#0284c7' : '#0f172a'} strokeWidth={1.8} />
            {/* NC 11-12 at x=60 */}
            <line x1={60} y1={12} x2={60} y2={26} stroke="#0f172a" strokeWidth={1.6} />
            <line x1={60} y1={26} x2={68} y2={26} stroke="#0f172a" strokeWidth={1.6} />
            <line x1={60} y1={54} x2={60} y2={68} stroke="#0f172a" strokeWidth={1.6} />
            <line x1={60} y1={54} x2={active ? 70 : 66} y2={active ? 30 : 24} stroke="#0f172a" strokeWidth={1.8} />
            <text x={40} y={44} textAnchor="middle" fontSize={8.5} fontWeight={600} fill="#0284c7" fontFamily="var(--font-mono)">
              P≥{String(instance.params.thresholdBar ?? 3.5)}
            </text>
          </g>
        );

      case 'relay_coil': {
        const cStroke = faulted ? '#dc2626' : energized ? '#d97706' : '#0f172a';
        return (
          <g>
            <rect x={4} y={8} width={w - 8} height={h - 16} fill="transparent" />
            <line x1={20} y1={12} x2={20} y2={26} stroke={cStroke} strokeWidth={1.8} />
            <line x1={20} y1={54} x2={20} y2={68} stroke={cStroke} strokeWidth={1.8} />
            <rect
              x={7}
              y={26}
              width={26}
              height={28}
              fill={energized ? '#fde68a' : '#ffffff'}
              stroke={cStroke}
              strokeWidth={1.8}
            />
          </g>
        );
      }

      case 'contactor_coil': {
        const cStroke = faulted ? '#dc2626' : energized ? '#d97706' : '#0f172a';
        return (
          <g>
            <rect x={4} y={8} width={w - 8} height={h - 16} fill="transparent" />
            <line x1={20} y1={12} x2={20} y2={26} stroke={cStroke} strokeWidth={1.8} />
            <line x1={20} y1={54} x2={20} y2={68} stroke={cStroke} strokeWidth={1.8} />
            <rect
              x={6}
              y={26}
              width={28}
              height={28}
              fill={energized ? '#fde68a' : '#ffffff'}
              stroke={cStroke}
              strokeWidth={1.8}
            />
            <line x1={12} y1={26} x2={12} y2={54} stroke={cStroke} strokeWidth={1.6} />
          </g>
        );
      }

      case 'relay_dpdt':
      case 'contactor_3p': {
        const isContactor = instance.type === 'contactor_3p';
        return (
          <g>
            <rect x={6} y={12} width={w - 12} height={h - 24} rx={4} fill={energized ? '#fffbeb' : '#ffffff'} stroke={energized ? '#d97706' : strokeMain} strokeWidth={1.7} />
            {/* Coil box A1-A2 */}
            <rect x={12} y={24} width={16} height={32} fill={energized ? '#fde68a' : '#f8fafc'} stroke={energized ? '#d97706' : '#0f172a'} strokeWidth={1.6} />
            <line x1={20} y1={12} x2={20} y2={24} stroke="#0f172a" strokeWidth={1.5} />
            <line x1={20} y1={56} x2={20} y2={68} stroke="#0f172a" strokeWidth={1.5} />
            {/* Mechanical linkage dashed line */}
            <line x1={28} y1={40} x2={w - 16} y2={40} stroke="#94a3b8" strokeDasharray="3 2" strokeWidth={1.2} />
            {isContactor ? (
              <>
                {[60, 100, 140, 160].map((px) => (
                  <g key={px}>
                    <line x1={px} y1={12} x2={px} y2={26} stroke="#0f172a" strokeWidth={1.6} />
                    <line x1={px} y1={54} x2={px} y2={68} stroke="#0f172a" strokeWidth={1.6} />
                    <line
                      x1={px}
                      y1={54}
                      x2={energized ? px : px - 8}
                      y2={energized ? 26 : 27}
                      stroke={energized ? '#d97706' : '#0f172a'}
                      strokeWidth={2}
                    />
                  </g>
                ))}
                {/* NC 21-22 at x=180 */}
                <line x1={180} y1={12} x2={180} y2={26} stroke="#0f172a" strokeWidth={1.6} />
                <line x1={180} y1={26} x2={188} y2={26} stroke="#0f172a" strokeWidth={1.6} />
                <line x1={180} y1={54} x2={180} y2={68} stroke="#0f172a" strokeWidth={1.6} />
                <line
                  x1={180}
                  y1={54}
                  x2={energized ? 191 : 186}
                  y2={energized ? 30 : 24}
                  stroke="#0f172a"
                  strokeWidth={1.8}
                />
              </>
            ) : (
              <>
                {[60, 100].map((px) => (
                  <g key={px}>
                    <line
                      x1={px}
                      y1={16}
                      x2={energized ? px + 20 : px}
                      y2={64}
                      stroke={energized ? '#d97706' : '#0f172a'}
                      strokeWidth={2}
                    />
                  </g>
                ))}
              </>
            )}
          </g>
        );
      }

      case 'timer_ton':
      case 'timer_tof': {
        const isTon = instance.type === 'timer_ton';
        const progress = runtime?.timerProgress ?? 0;
        return (
          <g>
            <rect x={6} y={12} width={w - 12} height={h - 24} rx={4} fill={energized ? '#fffbeb' : '#ffffff'} stroke={energized ? '#d97706' : strokeMain} strokeWidth={1.6} />
            <rect x={12} y={24} width={16} height={32} fill={energized ? '#fde68a' : '#f8fafc'} stroke="#0f172a" strokeWidth={1.5} />
            <line x1={12} y1={24} x2={28} y2={56} stroke="#0f172a" strokeWidth={1.2} />
            <text x={44} y={36} fontSize={9} fontWeight={700} fill="#0f172a" fontFamily="var(--font-mono)">
              {isTon ? 'TON' : 'TOF'}
            </text>
            <rect x={42} y={44} width={28} height={6} rx={2} fill="#e2e8f0" />
            <rect x={42} y={44} width={28 * progress} height={6} rx={2} fill="#d97706" />
            <line
              x1={80}
              y1={16}
              x2={active ? 100 : 60}
              y2={64}
              stroke={active ? '#059669' : '#0f172a'}
              strokeWidth={2}
            />
          </g>
        );
      }

      case 'indicator_lamp': {
        const colorName = String(instance.params.color ?? 'green');
        const palette = LAMP_COLORS[colorName] ?? LAMP_COLORS.green;
        return (
          <g>
            <circle
              cx={20}
              cy={40}
              r={18}
              fill={energized ? palette.on : '#f8fafc'}
              stroke={energized ? palette.on : strokeMain}
              strokeWidth={2}
            />
            {energized && (
              <circle cx={20} cy={40} r={24} fill="none" stroke={palette.glow} strokeWidth={3} opacity={0.65} />
            )}
            <line x1={8} y1={28} x2={32} y2={52} stroke={energized ? '#ffffff' : '#64748b'} strokeWidth={1.6} />
            <line x1={32} y1={28} x2={8} y2={52} stroke={energized ? '#ffffff' : '#64748b'} strokeWidth={1.6} />
          </g>
        );
      }

      case 'buzzer':
        return (
          <g>
            <path d="M 10 26 L 34 26 L 34 46 A 12 12 0 0 1 10 46 Z" fill={energized ? '#fde68a' : '#ffffff'} stroke={strokeMain} strokeWidth={1.8} />
            {energized && (
              <>
                <path d="M 42 32 Q 48 40 42 48" fill="none" stroke="#d97706" strokeWidth={2} />
                <path d="M 48 28 Q 56 40 48 52" fill="none" stroke="#d97706" strokeWidth={2} />
              </>
            )}
          </g>
        );

      case 'solenoid_coil':
        return (
          <g>
            <rect x={8} y={20} width={w - 16} height={h - 40} rx={3} fill={energized ? '#fef3c7' : '#ffffff'} stroke={energized ? '#d97706' : strokeMain} strokeWidth={1.8} />
            <line x1={12} y1={22} x2={w - 12} y2={h - 22} stroke={energized ? '#d97706' : '#64748b'} strokeWidth={1.5} />
            <text x={w / 2} y={44} textAnchor="middle" fontSize={10} fontWeight={700} fill="#0f172a" fontFamily="var(--font-mono)">
              {instance.label}
            </text>
          </g>
        );

      case 'motor_dc':
      case 'motor_1ph':
      case 'motor_3ph':
      case 'motor_3ph_6t': {
        const rpm = runtime?.motorRpm ?? 0;
        const dir = runtime?.motorDirection ?? 0;
        const cx = w / 2;
        const cy = h / 2 + 4;
        const spinClass = dir > 0 ? 'animate-[rotor-spin_0.7s_linear_infinite]' : dir < 0 ? 'animate-[rotor-spin_0.7s_linear_infinite_reverse]' : '';
        return (
          <g>
            <circle cx={cx} cy={cy} r={24} fill={rpm > 0 ? '#ecfdf5' : '#ffffff'} stroke={rpm > 0 ? '#059669' : strokeMain} strokeWidth={2} />
            <g style={{ transformOrigin: `${cx}px ${cy}px` }} className={spinClass}>
              <line x1={cx - 14} y1={cy} x2={cx + 14} y2={cy} stroke={rpm > 0 ? '#059669' : '#cbd5e1'} strokeWidth={2} />
              <line x1={cx} y1={cy - 14} x2={cx} y2={cy + 14} stroke={rpm > 0 ? '#059669' : '#cbd5e1'} strokeWidth={2} />
            </g>
            <circle cx={cx} cy={cy} r={11} fill="#ffffff" />
            <text x={cx} y={cy + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill="#0f172a" fontFamily="var(--font-mono)">
              M
            </text>
            {rpm > 0 && (
              <text x={cx} y={cy + 36} textAnchor="middle" fontSize={9} fontWeight={600} fill="#059669" fontFamily="var(--font-mono)">
                {dir > 0 ? 'CW' : 'CCW'} {rpm}
              </text>
            )}
          </g>
        );
      }

      // ========================
      // PNEUMATIC SYMBOLS
      // ========================
      case 'compressor': {
        const pBar = Number(instance.params.pressureBar ?? 6);
        return (
          <g>
            <circle cx={30} cy={36} r={18} fill="#e0f2fe" stroke="#0284c7" strokeWidth={2} />
            <polygon points="30,22 23,34 37,34" fill="#0284c7" />
            <text x={30} y={47} textAnchor="middle" fontSize={9} fontWeight={600} fill="#0369a1" fontFamily="var(--font-mono)">
              {pBar}b
            </text>
          </g>
        );
      }

      case 'frl_unit':
        return (
          <g>
            <rect x={10} y={14} width={w - 20} height={h - 26} rx={3} fill="#f0f9ff" stroke="#0284c7" strokeWidth={1.8} />
            <line x1={26} y1={14} x2={26} y2={h - 12} stroke="#0284c7" strokeDasharray="3 2" strokeWidth={1.2} />
            <text x={48} y={36} textAnchor="middle" fontSize={9} fontWeight={600} fill="#0369a1" fontFamily="var(--font-mono)">
              {String(instance.params.setPressureBar ?? 6)} bar
            </text>
          </g>
        );

      case 'manifold_3':
        return (
          <g>
            <rect x={12} y={12} width={w - 24} height={16} rx={3} fill="#e0f2fe" stroke="#0284c7" strokeWidth={1.8} />
            <circle cx={20} cy={20} r={2.5} fill="#0284c7" />
            <circle cx={40} cy={20} r={2.5} fill="#0284c7" />
            <circle cx={60} cy={20} r={2.5} fill="#0284c7" />
          </g>
        );

      case 'exhaust_vent':
        return (
          <g>
            <polygon points="12,12 28,12 20,28" fill="#f1f5f9" stroke="#64748b" strokeWidth={1.6} />
          </g>
        );

      case 'port_plug':
        return (
          <g>
            <rect x={12} y={12} width={16} height={14} rx={2} fill="#dc2626" stroke="#991b1b" strokeWidth={1.5} />
            <line x1={14} y1={14} x2={26} y2={24} stroke="#ffffff" strokeWidth={1.5} />
          </g>
        );

      case 'pressure_gauge': {
        const pBar = runtime?.pressureBar ?? 0;
        const angle = -135 + Math.min(10, Math.max(0, pBar)) * 27;
        return (
          <g>
            <circle cx={30} cy={28} r={20} fill="#ffffff" stroke="#0284c7" strokeWidth={1.8} />
            <line
              x1={30}
              y1={28}
              x2={30 + 13 * Math.cos(((angle - 90) * Math.PI) / 180)}
              y2={28 + 13 * Math.sin(((angle - 90) * Math.PI) / 180)}
              stroke="#dc2626"
              strokeWidth={2}
            />
            <circle cx={30} cy={28} r={2.5} fill="#0f172a" />
            <text x={30} y={43} textAnchor="middle" fontSize={8} fontWeight={600} fill="#0369a1" fontFamily="var(--font-mono)">
              {pBar.toFixed(1)}b
            </text>
          </g>
        );
      }

      case 'valve_32_manual':
      case 'valve_32_solenoid': {
        const spool = runtime?.spoolPosition ?? 0;
        const isActuated = spool === 1;
        const isManual = instance.type === 'valve_32_manual';
        const sol14 = String(instance.params.solenoid14 ?? 'Y1');
        const momentary = Boolean(instance.params.momentary);
        const bodyStroke = faulted ? '#dc2626' : '#0f172a';
        const leftColor = isActuated ? '#0284c7' : '#64748b';
        const rightColor = !isActuated ? '#0284c7' : '#64748b';
        return (
          <g>
            {/* Left operator: ISO pushbutton or ISO solenoid */}
            {isManual ? (
              <g>
                <path d="M 9 22 L 4 22 L 4 38 L 9 38" fill="none" stroke={bodyStroke} strokeWidth={1.7} />
                <line x1={4} y1={27} x2={20} y2={27} stroke={bodyStroke} strokeWidth={1.6} />
                <line x1={4} y1={33} x2={20} y2={33} stroke={bodyStroke} strokeWidth={1.6} />
                {!momentary && (
                  <path d="M 10 33 L 12 36 L 14 33" fill="none" stroke={bodyStroke} strokeWidth={1.3} />
                )}
              </g>
            ) : (
              <g>
                <rect
                  x={2}
                  y={23}
                  width={18}
                  height={14}
                  fill={isActuated ? '#fde68a' : '#ffffff'}
                  stroke={isActuated ? '#d97706' : bodyStroke}
                  strokeWidth={1.6}
                />
                <line
                  x1={2}
                  y1={37}
                  x2={20}
                  y2={23}
                  stroke={isActuated ? '#d97706' : bodyStroke}
                  strokeWidth={1.5}
                />
                <text x={11} y={19} textAnchor="middle" fontSize={7.5} fontWeight={700} fill="#0f172a" fontFamily="var(--font-mono)">
                  {sol14}
                </text>
              </g>
            )}
            {/* 2 ISO chamber squares: left [20..60], right [60..100] */}
            <rect x={20} y={12} width={40} height={36} fill={isActuated ? '#e0f2fe' : '#ffffff'} stroke={bodyStroke} strokeWidth={1.7} />
            <rect x={60} y={12} width={40} height={36} fill={!isActuated ? '#e0f2fe' : '#ffffff'} stroke={bodyStroke} strokeWidth={1.7} />
            {/* Left chamber (actuated): 1 -> 2, 3 plugged */}
            {renderIsoArrow('32_l_12', 30, 48, 30, 12, leftColor, isActuated ? 1.8 : 1.4)}
            {renderIsoPlug('32_l_3', 50, 48, 'up', leftColor, isActuated ? 1.8 : 1.4)}
            {/* Right chamber (normal): 2 -> 3, 1 plugged */}
            {renderIsoPlug('32_r_1', 70, 48, 'up', rightColor, !isActuated ? 1.8 : 1.4)}
            {renderIsoArrow('32_r_23', 70, 12, 90, 48, rightColor, !isActuated ? 1.8 : 1.4)}
            {/* Right ISO return spring */}
            <path
              d="M 100 30 L 103 23 L 106 37 L 109 23 L 112 37 L 115 23 L 118 30"
              fill="none"
              stroke={bodyStroke}
              strokeWidth={1.5}
              strokeLinejoin="round"
            />
          </g>
        );
      }

      case 'valve_52_single':
      case 'valve_52_double': {
        const spool = runtime?.spoolPosition ?? 0;
        const isActuated = spool === 1;
        const isDouble = instance.type === 'valve_52_double';
        const sol14 = String(instance.params.solenoid14 ?? 'Y1');
        const sol12 = String(instance.params.solenoid12 ?? 'Y2');
        const bodyStroke = faulted ? '#dc2626' : '#0f172a';
        const leftColor = isActuated ? '#0284c7' : '#64748b';
        const rightColor = !isActuated ? '#0284c7' : '#64748b';
        return (
          <g>
            {/* Left ISO solenoid 14 */}
            <rect
              x={2}
              y={23}
              width={20}
              height={14}
              fill={isActuated ? '#fde68a' : '#ffffff'}
              stroke={isActuated ? '#d97706' : bodyStroke}
              strokeWidth={1.6}
            />
            <line x1={2} y1={37} x2={22} y2={23} stroke={isActuated ? '#d97706' : bodyStroke} strokeWidth={1.5} />
            <text x={12} y={19} textAnchor="middle" fontSize={7.5} fontWeight={700} fill="#0f172a" fontFamily="var(--font-mono)">
              {sol14}
            </text>

            {/* 2 ISO chamber squares: left [22..70], right [70..118] */}
            <rect x={22} y={12} width={48} height={36} fill={isActuated ? '#e0f2fe' : '#ffffff'} stroke={bodyStroke} strokeWidth={1.7} />
            <rect x={70} y={12} width={48} height={36} fill={!isActuated ? '#e0f2fe' : '#ffffff'} stroke={bodyStroke} strokeWidth={1.7} />

            {/* Left chamber (pos 14): 5 plugged, 1 -> 4, 2 -> 3 */}
            {renderIsoPlug('52_l_5', 30, 48, 'up', leftColor, isActuated ? 1.8 : 1.4)}
            {renderIsoArrow('52_l_14', 46, 48, 38, 12, leftColor, isActuated ? 1.8 : 1.4)}
            {renderIsoArrow('52_l_23', 54, 12, 62, 48, leftColor, isActuated ? 1.8 : 1.4)}

            {/* Right chamber (pos 12 / rest): 4 -> 5, 1 -> 2, 3 plugged */}
            {renderIsoArrow('52_r_45', 86, 12, 78, 48, rightColor, !isActuated ? 1.8 : 1.4)}
            {renderIsoArrow('52_r_12', 94, 48, 102, 12, rightColor, !isActuated ? 1.8 : 1.4)}
            {renderIsoPlug('52_r_3', 110, 48, 'up', rightColor, !isActuated ? 1.8 : 1.4)}

            {/* Right operator: ISO solenoid 12 or ISO return spring */}
            {isDouble ? (
              <g>
                <rect
                  x={118}
                  y={23}
                  width={20}
                  height={14}
                  fill={!isActuated ? '#fde68a' : '#ffffff'}
                  stroke={!isActuated ? '#d97706' : bodyStroke}
                  strokeWidth={1.6}
                />
                <line x1={118} y1={37} x2={138} y2={23} stroke={!isActuated ? '#d97706' : bodyStroke} strokeWidth={1.5} />
                <text x={128} y={19} textAnchor="middle" fontSize={7.5} fontWeight={700} fill="#0f172a" fontFamily="var(--font-mono)">
                  {sol12}
                </text>
              </g>
            ) : (
              <path
                d="M 118 30 L 121 23 L 125 37 L 129 23 L 133 37 L 136 23 L 138 30"
                fill="none"
                stroke={bodyStroke}
                strokeWidth={1.5}
                strokeLinejoin="round"
              />
            )}
          </g>
        );
      }

      case 'valve_53_center': {
        const spool = runtime?.spoolPosition ?? 0;
        const sol14 = String(instance.params.solenoid14 ?? 'Y1');
        const sol12 = String(instance.params.solenoid12 ?? 'Y2');
        const bodyStroke = faulted ? '#dc2626' : '#0f172a';
        const leftColor = spool === 1 ? '#0284c7' : '#64748b';
        const centerColor = spool === 0 ? '#0284c7' : '#64748b';
        const rightColor = spool === 2 ? '#0284c7' : '#64748b';
        return (
          <g>
            {/* Left solenoid 14 + centering spring */}
            <rect
              x={2}
              y={23}
              width={14}
              height={14}
              fill={spool === 1 ? '#fde68a' : '#ffffff'}
              stroke={spool === 1 ? '#d97706' : bodyStroke}
              strokeWidth={1.5}
            />
            <line x1={2} y1={37} x2={16} y2={23} stroke={spool === 1 ? '#d97706' : bodyStroke} strokeWidth={1.4} />
            <path d="M 16 30 L 18 25 L 20 35 L 22 25 L 24 30" fill="none" stroke={bodyStroke} strokeWidth={1.3} />
            <text x={9} y={19} textAnchor="middle" fontSize={7.5} fontWeight={700} fill="#0f172a" fontFamily="var(--font-mono)">
              {sol14}
            </text>

            {/* 3 ISO chamber squares: [24..68], [68..112], [112..156] */}
            <rect x={24} y={12} width={44} height={36} fill={spool === 1 ? '#e0f2fe' : '#ffffff'} stroke={bodyStroke} strokeWidth={1.7} />
            <rect x={68} y={12} width={44} height={36} fill={spool === 0 ? '#e0f2fe' : '#ffffff'} stroke={bodyStroke} strokeWidth={1.7} />
            <rect x={112} y={12} width={44} height={36} fill={spool === 2 ? '#e0f2fe' : '#ffffff'} stroke={bodyStroke} strokeWidth={1.7} />

            {/* Left square (pos 14): 5 plugged, 1 -> 4, 2 -> 3 */}
            {renderIsoPlug('53_l_5', 30, 48, 'up', leftColor, spool === 1 ? 1.8 : 1.4)}
            {renderIsoArrow('53_l_14', 46, 48, 38, 12, leftColor, spool === 1 ? 1.8 : 1.4)}
            {renderIsoArrow('53_l_23', 54, 12, 62, 48, leftColor, spool === 1 ? 1.8 : 1.4)}

            {/* Center square (pos 0): all 5 ports closed */}
            {renderIsoPlug('53_c_5', 74, 48, 'up', centerColor, spool === 0 ? 1.8 : 1.4)}
            {renderIsoPlug('53_c_4', 82, 12, 'down', centerColor, spool === 0 ? 1.8 : 1.4)}
            {renderIsoPlug('53_c_1', 90, 48, 'up', centerColor, spool === 0 ? 1.8 : 1.4)}
            {renderIsoPlug('53_c_2', 98, 12, 'down', centerColor, spool === 0 ? 1.8 : 1.4)}
            {renderIsoPlug('53_c_3', 106, 48, 'up', centerColor, spool === 0 ? 1.8 : 1.4)}

            {/* Right square (pos 12): 4 -> 5, 1 -> 2, 3 plugged */}
            {renderIsoArrow('53_r_45', 126, 12, 118, 48, rightColor, spool === 2 ? 1.8 : 1.4)}
            {renderIsoArrow('53_r_12', 134, 48, 142, 12, rightColor, spool === 2 ? 1.8 : 1.4)}
            {renderIsoPlug('53_r_3', 150, 48, 'up', rightColor, spool === 2 ? 1.8 : 1.4)}

            {/* Right centering spring + solenoid 12 */}
            <path d="M 156 30 L 158 25 L 160 35 L 162 25 L 164 30" fill="none" stroke={bodyStroke} strokeWidth={1.3} />
            <rect
              x={164}
              y={23}
              width={14}
              height={14}
              fill={spool === 2 ? '#fde68a' : '#ffffff'}
              stroke={spool === 2 ? '#d97706' : bodyStroke}
              strokeWidth={1.5}
            />
            <line x1={164} y1={37} x2={178} y2={23} stroke={spool === 2 ? '#d97706' : bodyStroke} strokeWidth={1.4} />
            <text x={171} y={19} textAnchor="middle" fontSize={7.5} fontWeight={700} fill="#0f172a" fontFamily="var(--font-mono)">
              {sol12}
            </text>
          </g>
        );
      }

      case 'flow_control': {
        const pct = Number(instance.params.throttlePct ?? 40);
        return (
          <g>
            <rect x={8} y={14} width={w - 16} height={h - 28} rx={4} fill="#ffffff" stroke="#0284c7" strokeWidth={1.6} />
            <path d="M 14 28 Q 20 38 14 52" fill="none" stroke="#0f172a" strokeWidth={1.6} />
            <path d="M 26 28 Q 20 38 26 52" fill="none" stroke="#0f172a" strokeWidth={1.6} />
            <line x1={12} y1={48} x2={30} y2={30} stroke="#0284c7" strokeWidth={1.5} />
            <text x={40} y={43} fontSize={8} fontWeight={600} fill="#0369a1" fontFamily="var(--font-mono)">
              {pct}%
            </text>
          </g>
        );
      }

      case 'check_valve':
        return (
          <g>
            <rect x={10} y={14} width={w - 20} height={h - 28} rx={3} fill="#ffffff" stroke="#0284c7" strokeWidth={1.6} />
            <circle cx={20} cy={32} r={5} fill="#ffffff" stroke="#0284c7" strokeWidth={1.6} />
            <path d="M 13 24 L 20 34 L 27 24" fill="none" stroke="#0284c7" strokeWidth={1.6} />
          </g>
        );

      case 'shuttle_or':
      case 'dual_pressure_and':
        return (
          <g>
            <rect x={12} y={14} width={w - 24} height={h - 26} rx={3} fill="#ffffff" stroke="#0284c7" strokeWidth={1.6} />
            <text x={w / 2} y={36} textAnchor="middle" fontSize={10} fontWeight={700} fill="#0369a1" fontFamily="var(--font-mono)">
              {instance.type === 'shuttle_or' ? 'OR (≥1)' : 'AND (&)'}
            </text>
          </g>
        );

      case 'cylinder_single':
      case 'cylinder_double': {
        const isSingle = instance.type === 'cylinder_single';
        const pos = runtime?.pistonNorm ?? 0;
        const mm = runtime?.pistonMm ?? 0;
        const travelPx = pos * 34;
        return (
          <g>
            {/* Barrel */}
            <rect x={10} y={14} width={96} height={34} rx={2} fill="#f8fafc" stroke={faulted ? '#dc2626' : '#0284c7'} strokeWidth={1.8} />
            {/* Single-acting spring */}
            {isSingle && (
              <path
                d={`M ${34 + travelPx} 31 L ${42 + travelPx * 0.7} 23 L ${54 + travelPx * 0.5} 39 L ${68 + travelPx * 0.3} 23 L 96 31`}
                fill="none"
                stroke="#64748b"
                strokeWidth={1.5}
              />
            )}
            {/* Piston head */}
            <rect x={18 + travelPx} y={16} width={10} height={30} fill="#0284c7" />
            {/* Piston rod */}
            <rect x={28 + travelPx} y={27} width={86} height={8} rx={1} fill="#94a3b8" stroke="#475569" strokeWidth={1.2} />
            <text x={58} y={10} textAnchor="middle" fontSize={9} fontWeight={600} fill="#0369a1" fontFamily="var(--font-mono)">
              {mm.toFixed(0)} mm
            </text>
          </g>
        );
      }

      default:
        return (
          <rect x={8} y={12} width={w - 16} height={h - 24} rx={4} fill="#ffffff" stroke={strokeMain} strokeWidth={1.6} />
        );
    }
  };

  return (
    <g>
      {renderPortStubs()}
      {renderBody()}
    </g>
  );
}
