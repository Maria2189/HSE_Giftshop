/**
 * Marquee — бегущая строка преимуществ.
 *
 * Тёмная полоса между секциями с непрерывно прокручивающимся текстом.
 * Контент дублируется внутри для бесшовной анимации.
 *
 * По умолчанию используется на главной между Hero и Categories.
 */
import { Box } from '@mui/material';
import { colors, fonts } from '../../theme/theme';

interface Props {
  /** Список фраз */
  items?: string[];
  /** Скорость прокрутки в секундах (полный цикл) */
  duration?: number;
}

const DEFAULT_ITEMS = [
  'Бесплатная доставка от 5 000 ₽',
  'Подарочная упаковка ручной работы',
  'Личный сценарий вечера',
  'Сертификаты от 1 000 ₽',
];

export default function Marquee({ items = DEFAULT_ITEMS, duration = 30 }: Props) {
  // Дублируем для бесшовной прокрутки
  const doubled = [...items, ...items];

  return (
    <Box
      sx={{
        backgroundColor: colors.azureNight,
        color: colors.goldShimmer,
        overflow: 'hidden',
        padding: '18px 0',
        borderTop: `1px solid rgba(212, 175, 55, 0.2)`,
        borderBottom: `1px solid rgba(212, 175, 55, 0.2)`,
      }}
    >
      <Box
        sx={{
          display: 'flex',
          whiteSpace: 'nowrap',
          animation: `marquee ${duration}s linear infinite`,
          fontFamily: fonts.display,
          fontStyle: 'italic',
          fontSize: '1.05rem',
          fontWeight: 400,
        }}
      >
        {doubled.map((text, idx) => (
          <Box
            key={idx}
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: '48px',
              paddingRight: '48px',
              flexShrink: 0,
            }}
          >
            <span>{text}</span>
            <Box component="span" sx={{ color: colors.gold, fontSize: '0.6rem' }}>
              ◆
            </Box>
          </Box>
        ))}
      </Box>
    </Box>
  );
}
