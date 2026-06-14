/**
 * SectionHeader — стандартный заголовок секции.
 *
 * Состоит из трёх элементов:
 *   - Eyebrow (моно-метка наверху)
 *   - Title — серифный, с возможным italic-словом внутри
 *   - Subtitle — Cormorant Italic, приглушённый
 *
 * Для italic-слова в заголовке используйте проп titleAccent — слово будет
 * вынесено отдельно после основного title с italic-стилем.
 *
 * Пример: <SectionHeader eyebrow="Три истории" title="Выберите" titleAccent="повод" />
 *         => «Выберите *повод*» (повод — Cormorant Italic, золотой)
 */
import { Box, Typography } from '@mui/material';
import { colors, fonts } from '../../theme/theme';
import Eyebrow from './Eyebrow';

interface Props {
  eyebrow?: string;
  title: string;
  /** Слово в курсиве после основного title (опционально) */
  titleAccent?: string;
  subtitle?: string;
  /** Выравнивание (по умолчанию center) */
  align?: 'left' | 'center';
  /** Для тёмных секций */
  inverted?: boolean;
}

export default function SectionHeader({
  eyebrow,
  title,
  titleAccent,
  subtitle,
  align = 'center',
  inverted = false,
}: Props) {
  return (
    <Box
      sx={{
        textAlign: align,
        marginBottom: { xs: '48px', md: '72px' },
        ...(align === 'left' && { display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }),
      }}
    >
      {eyebrow && (
        <Eyebrow
          variant={inverted ? 'light' : 'dark'}
          sx={{ marginBottom: '20px' }}
        >
          {eyebrow}
        </Eyebrow>
      )}
      <Typography
        component="h2"
        sx={{
          fontFamily: fonts.serif,
          fontWeight: 400,
          fontSize: { xs: '2.2rem', md: '3.4rem' },
          lineHeight: 1.1,
          letterSpacing: '-0.01em',
          color: inverted ? colors.ivory : colors.azureDeep,
          marginBottom: subtitle ? '16px' : 0,
        }}
      >
        {title}
        {titleAccent && (
          <Box
            component="span"
            sx={{
              fontFamily: fonts.display,
              fontStyle: 'italic',
              fontWeight: 300,
              color: inverted ? colors.goldShimmer : colors.goldDark,
              marginLeft: '0.3em',
            }}
          >
            {titleAccent}
          </Box>
        )}
      </Typography>
      {subtitle && (
        <Typography
          sx={{
            fontFamily: fonts.display,
            fontStyle: 'italic',
            fontWeight: 300,
            fontSize: '1.2rem',
            color: inverted ? 'rgba(250, 247, 240, 0.7)' : colors.textMuted,
            maxWidth: 540,
            margin: align === 'center' ? '0 auto' : 0,
            lineHeight: 1.5,
          }}
        >
          {subtitle}
        </Typography>
      )}
    </Box>
  );
}
