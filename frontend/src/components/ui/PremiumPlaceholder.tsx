/**
 * PremiumPlaceholder — заменяет старый GiftSetPlaceholder.
 *
 * Используется в карточках наборов в каталоге и на детальной странице,
 * когда у набора нет фото. Тематический градиент в зависимости от категории
 * (киновечер — тёмно-зелёный, ужин — бургунди + teal, игры — бирюза).
 *
 * Декоративная композиция:
 *   - тонкая золотая рамка внутри (отступ 20px)
 *   - короткие декоративные линии сверху и снизу
 *   - название набора в Cormorant Italic
 */
import { Box } from '@mui/material';
import { colors, fonts } from '../../theme/theme';

interface Props {
  name: string;
  /** slug категории — для выбора тематического градиента */
  categorySlug?: string;
  height?: number | string;
  /** Маленькая метка-номер сверху-слева */
  meta?: string;
}

// Тематические фоны для каждой категории
const themeBg = (slug?: string) => {
  switch (slug) {
    case 'cinema':
    case 'kinovecher':
    case 'kino':
      return `radial-gradient(ellipse at 30% 20%, rgba(212, 175, 55, 0.18) 0%, transparent 50%),
              linear-gradient(160deg, ${colors.azureNight} 0%, ${colors.azureDeep} 60%, #051F22 100%)`;
    case 'romantic':
    case 'dinner':
    case 'romanticheskij':
      return `radial-gradient(ellipse at 70% 30%, rgba(212, 175, 55, 0.25) 0%, transparent 55%),
              linear-gradient(160deg, #4A1A2E 0%, ${colors.azureDeep} 100%)`;
    case 'family':
    case 'games':
    case 'semejnye':
      return `radial-gradient(ellipse at 50% 80%, rgba(91, 175, 181, 0.3) 0%, transparent 60%),
              linear-gradient(160deg, ${colors.azureDark} 0%, ${colors.azureNight} 100%)`;
    default:
      return `linear-gradient(135deg, ${colors.azure} 0%, ${colors.azureDark} 100%)`;
  }
};

export default function PremiumPlaceholder({ name, categorySlug, height = 240, meta }: Props) {
  return (
    <Box
      sx={{
        height,
        width: '100%',
        position: 'relative',
        background: themeBg(categorySlug),
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: colors.ivory,
        textAlign: 'center',
        overflow: 'hidden',
      }}
    >
      {/* Внутренняя золотая рамка */}
      <Box
        sx={{
          position: 'absolute',
          inset: '20px',
          border: `0.5px solid rgba(212, 175, 55, 0.4)`,
          pointerEvents: 'none',
        }}
      />

      {/* Декоративные короткие линии сверху и снизу */}
      <Box
        sx={{
          position: 'absolute',
          top: '40px',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '50px',
          height: '1px',
          backgroundColor: colors.gold,
          opacity: 0.7,
        }}
      />
      <Box
        sx={{
          position: 'absolute',
          bottom: '40px',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '50px',
          height: '1px',
          backgroundColor: colors.gold,
          opacity: 0.7,
        }}
      />

      {/* Метка-номер */}
      {meta && (
        <Box
          sx={{
            position: 'absolute',
            top: '32px',
            left: '32px',
            fontFamily: fonts.mono,
            fontSize: '0.65rem',
            letterSpacing: '0.25em',
            color: colors.goldShimmer,
            textTransform: 'uppercase',
            zIndex: 1,
          }}
        >
          {meta}
        </Box>
      )}

      {/* Название */}
      <Box
        sx={{
          fontFamily: fonts.display,
          fontStyle: 'italic',
          fontSize: { xs: '1.4rem', md: '1.7rem' },
          fontWeight: 400,
          letterSpacing: '0.02em',
          padding: '0 36px',
          maxWidth: '90%',
          lineHeight: 1.25,
        }}
      >
        {name}
      </Box>
    </Box>
  );
}
