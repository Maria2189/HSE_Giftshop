/**
 * CategoryIllustration — тематический SVG для каждой категории.
 *
 * Используется внутри карточек категорий на главной (HomePage).
 * Не зависит от внешних картинок — всё рисуется через SVG.
 *
 * Поддерживаемые типы:
 *   - 'cinema'  — кинокатушка с полосой плёнки
 *   - 'dinner'  — два бокала + луна + звёзды
 *   - 'games'   — два игральных кубика + дуги
 *   - default   — простой круг
 */
import { Box } from '@mui/material';

interface Props {
  type: 'cinema' | 'dinner' | 'games' | string;
  size?: number | string;
  /** Цвет линий, по умолчанию приглушённое золото */
  color?: string;
}

export default function CategoryIllustration({
  type,
  size = '70%',
  color = 'rgba(212,175,55,0.6)',
}: Props) {
  return (
    <Box
      sx={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        opacity: 0.45,
        transition: 'opacity 0.5s ease, transform 0.8s ease',
        '.cat-card:hover &': {
          opacity: 0.7,
          transform: 'rotate(2deg) scale(1.04)',
        },
      }}
    >
      <Box
        component="svg"
        viewBox="0 0 200 200"
        fill="none"
        stroke={color}
        strokeWidth="0.8"
        sx={{ width: size, height: size }}
      >
        {type === 'cinema' && (
          <>
            {/* Кинокатушка */}
            <circle cx="100" cy="100" r="70" />
            <circle cx="100" cy="100" r="55" />
            <circle cx="100" cy="100" r="14" fill="rgba(212,175,55,0.4)" />
            <circle cx="100" cy="42" r="6" />
            <circle cx="100" cy="158" r="6" />
            <circle cx="42" cy="100" r="6" />
            <circle cx="158" cy="100" r="6" />
            <circle cx="59" cy="59" r="6" />
            <circle cx="141" cy="59" r="6" />
            <circle cx="59" cy="141" r="6" />
            <circle cx="141" cy="141" r="6" />
            {/* Полоска плёнки */}
            <line x1="20" y1="180" x2="180" y2="180" stroke="rgba(245,220,149,0.4)" />
            <line x1="30" y1="190" x2="170" y2="190" stroke="rgba(245,220,149,0.3)" />
          </>
        )}

        {type === 'dinner' && (
          <>
            {/* Два бокала */}
            <path d="M 60 50 Q 60 90 80 90 L 80 130 L 70 140 L 70 145 L 90 145 L 90 140 L 80 130" />
            <path d="M 140 50 Q 140 90 120 90 L 120 130 L 130 140 L 130 145 L 110 145 L 110 140 L 120 130" />
            {/* Вино в бокалах */}
            <path d="M 65 70 Q 65 88 80 88 Q 95 88 95 70 Z" fill="rgba(212,175,55,0.25)" stroke="none" />
            <path d="M 105 70 Q 105 88 120 88 Q 135 88 135 70 Z" fill="rgba(212,175,55,0.25)" stroke="none" />
            {/* Звёзды */}
            <circle cx="100" cy="30" r="2" fill="rgba(245,220,149,0.6)" stroke="none" />
            <circle cx="40" cy="40" r="1.5" fill="rgba(245,220,149,0.5)" stroke="none" />
            <circle cx="160" cy="40" r="1.5" fill="rgba(245,220,149,0.5)" stroke="none" />
            {/* Луна */}
            <circle cx="100" cy="170" r="22" stroke="rgba(245,220,149,0.4)" />
            <path d="M 90 158 Q 88 170 90 182" stroke="rgba(245,220,149,0.6)" />
          </>
        )}

        {type === 'games' && (
          <>
            {/* Два игральных кубика */}
            <g transform="translate(50, 70) rotate(-10)">
              <rect x="0" y="0" width="50" height="50" rx="4" />
              <circle cx="12" cy="12" r="3" fill="rgba(212,175,55,0.5)" stroke="none" />
              <circle cx="38" cy="12" r="3" fill="rgba(212,175,55,0.5)" stroke="none" />
              <circle cx="12" cy="38" r="3" fill="rgba(212,175,55,0.5)" stroke="none" />
              <circle cx="38" cy="38" r="3" fill="rgba(212,175,55,0.5)" stroke="none" />
              <circle cx="25" cy="25" r="3" fill="rgba(212,175,55,0.5)" stroke="none" />
            </g>
            <g transform="translate(110, 90) rotate(15)">
              <rect x="0" y="0" width="50" height="50" rx="4" />
              <circle cx="25" cy="25" r="3" fill="rgba(212,175,55,0.5)" stroke="none" />
            </g>
            {/* Дуги */}
            <path d="M 30 40 Q 100 20 170 40" strokeDasharray="2 4" />
            <path d="M 30 170 Q 100 190 170 170" strokeDasharray="2 4" />
            {/* Метки игроков */}
            <circle cx="40" cy="170" r="6" />
            <circle cx="80" cy="170" r="6" />
            <circle cx="120" cy="170" r="6" />
            <circle cx="160" cy="170" r="6" />
          </>
        )}

        {type !== 'cinema' && type !== 'dinner' && type !== 'games' && (
          <>
            <circle cx="100" cy="100" r="60" />
            <circle cx="100" cy="100" r="40" />
          </>
        )}
      </Box>
    </Box>
  );
}
