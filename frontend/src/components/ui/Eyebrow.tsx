/**
 * Eyebrow — небольшая надпись над заголовком секции.
 *
 * Моноширинный шрифт, увеличенный letter-spacing, золотые тонкие линии слева/справа.
 * Используется как «коллекция MMXXVI / том первый», «три истории», и т.д.
 */
import { Box, BoxProps } from '@mui/material';
import { colors, fonts } from '../../theme/theme';

interface Props extends BoxProps {
  /** Показывать ли тонкие золотые линии по бокам */
  decorated?: boolean;
  /** Светлая (для тёмных фонов) или тёмная (для светлых) версия */
  variant?: 'dark' | 'light';
}

export default function Eyebrow({
  children,
  decorated = true,
  variant = 'dark',
  sx,
  ...rest
}: Props) {
  const textColor = variant === 'dark' ? colors.goldDark : colors.gold;
  const lineColor = variant === 'dark' ? colors.gold : colors.gold;

  return (
    <Box
      {...rest}
      sx={[
        {
          fontFamily: fonts.mono,
          fontSize: '0.7rem',
          fontWeight: 400,
          letterSpacing: '0.3em',
          textTransform: 'uppercase',
          color: textColor,
          display: 'inline-flex',
          alignItems: 'center',
          gap: '14px',
          ...(decorated && {
            '&::before, &::after': {
              content: '""',
              width: '30px',
              height: '1px',
              backgroundColor: lineColor,
              opacity: 0.7,
            },
          }),
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {children}
    </Box>
  );
}
