/**
 * SatinAzureButton — кнопка «лазурный атлас».
 *
 * Бирюзовый градиент + тонкий белый блик, который пробегает слева направо
 * каждые 3.5 секунды (как луч света по атласной ткани). Тонкая золотая рамка
 * становится ярче на hover.
 *
 * API такой же как у обычного MUI Button.
 */
import { Button, ButtonProps } from '@mui/material';
import { colors, fonts } from '../../theme/theme';
import { forwardRef } from 'react';

interface Props extends Omit<ButtonProps, 'variant' | 'color'> {
  /** Иконка-стрелка справа */
  arrow?: boolean;
  /** MUI polymorphic component prop */
  component?: React.ElementType;
  /** to-prop когда component=RouterLink */
  to?: string;
}

const SatinAzureButton = forwardRef<HTMLButtonElement, Props>(function SatinAzureButton(
  { children, arrow = false, sx, ...rest },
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
          padding: '18px 32px',
          color: colors.ivory,
          background: `linear-gradient(135deg, ${colors.azureDark} 0%, ${colors.azure} 50%, ${colors.azureDark} 100%)`,
          border: '1px solid rgba(212, 175, 55, 0.4)',
          position: 'relative',
          overflow: 'hidden',
          transition: 'all 0.3s ease',
          gap: '12px',
          '&::before': {
            content: '""',
            position: 'absolute',
            top: 0,
            left: '-150%',
            width: '100%',
            height: '100%',
            background: 'linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.25) 50%, transparent 100%)',
            animation: 'satin-sweep 3.5s ease-in-out infinite',
          },
          '&::after': arrow
            ? {
                content: '"→"',
                fontFamily: fonts.serif,
                fontWeight: 400,
                transition: 'transform 0.4s ease',
                display: 'inline-block',
                position: 'relative',
                zIndex: 1,
              }
            : undefined,
          '& > *': {
            position: 'relative',
            zIndex: 1,
          },
          '&:hover': {
            borderColor: colors.gold,
            transform: 'translateY(-2px)',
            background: `linear-gradient(135deg, ${colors.azureDark} 0%, ${colors.azure} 50%, ${colors.azureDark} 100%)`,
          },
          '&:hover::after': {
            transform: 'translateX(6px)',
          },
          '&.Mui-disabled': {
            background: colors.cream,
            color: colors.whisper,
            border: '1px solid transparent',
            '&::before': { display: 'none' },
          },
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {children}
    </Button>
  );
});

export default SatinAzureButton;
