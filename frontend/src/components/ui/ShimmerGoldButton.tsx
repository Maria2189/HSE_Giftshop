/**
 * ShimmerGoldButton — кнопка с эффектом «жидкого золота».
 *
 * Использует непрерывный анимированный градиент (5s) от тёмного золота через
 * самые светлые блики (#FFFEF5) обратно. Имитирует переливы расплавленного металла.
 *
 * При hover — увеличивается gold glow тень и стрелка прыгает вправо на 6px.
 *
 * API такой же как у обычного MUI Button: принимает все стандартные props,
 * включая component={RouterLink} to="..." для навигации.
 */
import { Button, ButtonProps } from '@mui/material';
import { colors, fonts } from '../../theme/theme';
import { forwardRef } from 'react';

interface Props extends Omit<ButtonProps, 'variant' | 'color'> {
  /** Иконка-стрелка справа (по умолчанию true) */
  arrow?: boolean;
  /** MUI polymorphic component prop (например, RouterLink) */
  component?: React.ElementType;
  /** to-prop когда component=RouterLink */
  to?: string;
}

const ShimmerGoldButton = forwardRef<HTMLButtonElement, Props>(function ShimmerGoldButton(
  { children, arrow = true, sx, ...rest },
  ref,
) {
  return (
    <Button
      ref={ref}
      {...rest}
      sx={[
        {
          fontFamily: fonts.sans,
          fontSize: '0.85rem',
          fontWeight: 500,
          letterSpacing: '0.18em',
          textTransform: 'uppercase',
          padding: '18px 36px',
          color: colors.azureNight,
          border: 'none',
          background: `linear-gradient(
            115deg,
            ${colors.goldDark} 0%,
            ${colors.gold} 20%,
            ${colors.goldShimmer} 40%,
            ${colors.goldPale} 50%,
            ${colors.goldShimmer} 60%,
            ${colors.gold} 80%,
            ${colors.goldDark} 100%
          )`,
          backgroundSize: '250% 100%',
          boxShadow: `0 8px 30px rgba(212, 175, 55, 0.35)`,
          animation: 'shimmer-gold 5s ease-in-out infinite',
          transition: 'all 0.4s ease',
          gap: '12px',
          // Стрелка
          '&::after': arrow
            ? {
                content: '"→"',
                fontFamily: fonts.serif,
                fontWeight: 400,
                transition: 'transform 0.4s ease',
                display: 'inline-block',
              }
            : undefined,
          '&:hover': {
            background: `linear-gradient(
              115deg,
              ${colors.goldDark} 0%,
              ${colors.gold} 20%,
              ${colors.goldShimmer} 40%,
              ${colors.goldPale} 50%,
              ${colors.goldShimmer} 60%,
              ${colors.gold} 80%,
              ${colors.goldDark} 100%
            )`,
            backgroundSize: '250% 100%',
            boxShadow: `0 12px 40px rgba(212, 175, 55, 0.55)`,
            transform: 'translateY(-2px)',
            color: colors.azureNight,
          },
          '&:hover::after': {
            transform: 'translateX(6px)',
          },
          '&.Mui-disabled': {
            background: `linear-gradient(115deg, ${colors.cream} 0%, ${colors.ivory} 50%, ${colors.cream} 100%)`,
            color: colors.whisper,
            boxShadow: 'none',
            animation: 'none',
          },
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {children}
    </Button>
  );
});

export default ShimmerGoldButton;
