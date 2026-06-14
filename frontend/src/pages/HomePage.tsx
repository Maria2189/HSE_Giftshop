import { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Box, Container, Typography } from '@mui/material';
import { catalogApi } from '../api/catalog';
import type { Category, GiftSetSummary } from '../api/types';
import { colors, fonts } from '../theme/theme';
import { formatPrice } from '../utils/format';

import ShimmerGoldButton from '../components/ui/ShimmerGoldButton';
import Eyebrow from '../components/ui/Eyebrow';
import SectionHeader from '../components/ui/SectionHeader';
import Marquee from '../components/ui/Marquee';
import DecorativeMedallion from '../components/ui/DecorativeMedallion';
import ScrollHint from '../components/ui/ScrollHint';
import CategoryIllustration from '../components/ui/CategoryIllustration';
import PremiumPlaceholder from '../components/ui/PremiumPlaceholder';

/**
 * HomePage — премиум-главная.
 *
 * Структура:
 *   1. Hero — тёмная teal-секция с созвездием на фоне, асимметричный grid
 *      (текст слева, медальон справа), shimmer-gold CTA
 *   2. Marquee — бегущая строка с преимуществами
 *   3. Categories — три большие тематические карточки
 *   4. Featured products — топ-3 набора в editorial-стиле
 *   5. Story — тёмная цитата с пульсирующим золотом
 *   6. Trust strip — четыре пункта с SVG иконками
 */
export default function HomePage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [featured, setFeatured] = useState<GiftSetSummary[]>([]);

  useEffect(() => {
    catalogApi
      .listCategories()
      .then(setCategories)
      .catch(() => {});
    catalogApi
      .listSets()
      .then((sets) => setFeatured(sets.slice(0, 3)))
      .catch(() => {});
  }, []);

  return (
    <Box>
      {/* ==================== HERO ==================== */}
      <Box
        sx={{
          minHeight: '100vh',
          background: `radial-gradient(ellipse at 20% 30%, ${colors.azureDark} 0%, ${colors.azureDeep} 45%, ${colors.azureNight} 100%)`,
          color: colors.ivory,
          position: 'relative',
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'center',
          padding: { xs: '120px 24px 80px', md: '100px 48px 80px' },
        }}
      >
        {/* Декоративный фон */}
        <HeroBackground />

        {/* Контент */}
        <Container
          maxWidth="lg"
          sx={{
            position: 'relative',
            zIndex: 2,
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: '1fr auto' },
            gap: { xs: '48px', md: '80px' },
            alignItems: 'center',
          }}
        >
          {/* Левая часть */}
          <Box>
            <Box
              sx={{
                opacity: 0,
                animation: 'fade-up 1s ease forwards',
                animationDelay: '0.2s',
                marginBottom: '32px',
              }}
            >
              <Eyebrow variant="light">Коллекция MMXXVI · Том первый</Eyebrow>
            </Box>

            {/* Главный заголовок с word-up анимацией */}
            <Typography
              component="h1"
              sx={{
                fontFamily: fonts.serif,
                fontWeight: 400,
                fontSize: { xs: '2.8rem', md: '6rem' },
                lineHeight: 0.98,
                letterSpacing: '-0.02em',
                marginBottom: '32px',
              }}
            >
              <Box sx={{ overflow: 'hidden' }}>
                <Word italic delay={0.4}>
                  Не просто
                </Word>{' '}
                <Word gold delay={0.55}>
                  подарок
                </Word>
              </Box>
              <Box sx={{ overflow: 'hidden' }}>
                <Word italic delay={0.7}>
                  а целый вечер
                </Word>{' '}
                <Word bold delay={0.85}>
                  впечатлений
                </Word>
              </Box>
            </Typography>

            {/* Подзаголовок */}
            <Typography
              sx={{
                fontFamily: fonts.display,
                fontStyle: 'italic',
                fontWeight: 300,
                fontSize: { xs: '1.1rem', md: '1.4rem' },
                lineHeight: 1.5,
                color: 'rgba(250, 247, 240, 0.85)',
                maxWidth: 540,
                marginBottom: '48px',
                opacity: 0,
                animation: 'fade-up 1s ease forwards',
                animationDelay: '1.1s',
              }}
            >
              Кинематограф у себя дома{' '}
              <Box component="span" sx={{ color: colors.gold, marginX: '8px' }}>
                ·
              </Box>
              Романтический ужин при свечах{' '}
              <Box component="span" sx={{ color: colors.gold, marginX: '8px' }}>
                ·
              </Box>
              Семейные истории за одним столом
            </Typography>

            {/* CTA */}
            <Box
              sx={{
                display: 'flex',
                gap: '20px',
                alignItems: 'center',
                flexWrap: 'wrap',
                opacity: 0,
                animation: 'fade-up 1s ease forwards',
                animationDelay: '1.3s',
              }}
            >
              <ShimmerGoldButton component={RouterLink} to="/catalog">
                Смотреть коллекцию
              </ShimmerGoldButton>

              <Box
                component="button"
                onClick={() => {
                  document.getElementById('story')?.scrollIntoView({ behavior: 'smooth' });
                }}
                sx={{
                  fontFamily: fonts.sans,
                  fontSize: '0.85rem',
                  fontWeight: 500,
                  letterSpacing: '0.18em',
                  textTransform: 'uppercase',
                  textDecoration: 'none',
                  color: colors.ivory,
                  border: '1px solid rgba(250, 247, 240, 0.3)',
                  background: 'transparent',
                  padding: '17px 28px',
                  cursor: 'pointer',
                  transition: 'all 0.3s',
                  '&:hover': {
                    borderColor: colors.gold,
                    color: colors.goldShimmer,
                    backgroundColor: 'rgba(212, 175, 55, 0.05)',
                  },
                }}
              >
                Наша история
              </Box>
            </Box>
          </Box>

          {/* Правая часть — медальон */}
          <Box
            sx={{
              display: { xs: 'flex', md: 'block' },
              justifyContent: 'center',
            }}
          >
            <DecorativeMedallion
              label="Атмосфера"
              number="III"
              caption="сценария"
              size={280}
            />
          </Box>
        </Container>

        <ScrollHint />
      </Box>

      {/* ==================== MARQUEE ==================== */}
      <Marquee />

      {/* ==================== CATEGORIES ==================== */}
      <Container maxWidth="lg" sx={{ paddingY: { xs: '80px', md: '120px' } }} id="categories">
        <SectionHeader
          eyebrow="Три истории"
          title="Выберите"
          titleAccent="повод"
          subtitle="Каждая коллекция — это отдельная атмосфера, продуманная до мелочей"
        />

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' },
            gap: '28px',
          }}
        >
          {categories.slice(0, 3).map((cat, idx) => (
            <CategoryCard
              key={cat.id}
              num={`0${idx + 1}`}
              name={cat.name}
              desc={cat.description || categoryTagline(cat.slug)}
              slug={cat.slug}
              type={categoryType(cat.slug)}
            />
          ))}
        </Box>
      </Container>

      {/* ==================== FEATURED PRODUCTS ==================== */}
      {featured.length > 0 && (
        <Box sx={{ backgroundColor: colors.cream, paddingY: { xs: '80px', md: '120px' } }}>
          <Container maxWidth="lg">
            <SectionHeader
              eyebrow="Том первый · избранное"
              title="Хиты"
              titleAccent="сезона"
              subtitle="Три набора, которые чаще всего выбирают для подарков в этом сезоне"
            />

            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' },
                gap: '32px',
              }}
            >
              {featured.map((set, idx) => (
                <FeaturedCard key={set.id} num={`0${idx + 1}`} set={set} />
              ))}
            </Box>
          </Container>
        </Box>
      )}

      {/* ==================== STORY ==================== */}
      <Box
        id="story"
        sx={{
          background: `radial-gradient(ellipse at center, ${colors.azureDeep} 0%, ${colors.azureNight} 70%, #051F22 100%)`,
          color: colors.ivory,
          paddingY: { xs: '100px', md: '140px' },
          paddingX: { xs: '24px', md: '48px' },
          position: 'relative',
          overflow: 'hidden',
          textAlign: 'center',
        }}
      >
        {/* Пульсирующее золотое сияние */}
        <Box
          sx={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            width: '800px',
            height: '800px',
            background: 'radial-gradient(circle, rgba(212, 175, 55, 0.08) 0%, transparent 60%)',
            animation: 'pulse-glow 8s ease-in-out infinite',
            pointerEvents: 'none',
          }}
        />

        <Box sx={{ maxWidth: 900, margin: '0 auto', position: 'relative', zIndex: 2 }}>
          <Box
            sx={{
              fontFamily: fonts.serif,
              fontStyle: 'italic',
              fontSize: '6rem',
              lineHeight: 1,
              color: colors.gold,
              opacity: 0.6,
              marginBottom: '-40px',
            }}
          >
            «
          </Box>
          <Typography
            sx={{
              fontFamily: fonts.serif,
              fontWeight: 400,
              fontSize: { xs: '1.6rem', md: '2.6rem' },
              lineHeight: 1.3,
              marginBottom: '40px',
            }}
          >
            Каждый набор — это не просто товар, а{' '}
            <Box
              component="span"
              sx={{
                fontFamily: fonts.display,
                fontStyle: 'italic',
                fontWeight: 300,
                color: colors.goldShimmer,
              }}
            >
              спектакль на одну ночь
            </Box>
            : декорации, реквизит и сценарий, который превращает обычный вечер в воспоминание.
          </Typography>
          <Eyebrow variant="light">Философия Gift Shop</Eyebrow>
        </Box>
      </Box>

      {/* ==================== TRUST STRIP ==================== */}
      <Container maxWidth="lg" sx={{ paddingY: '80px' }}>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' },
            gap: { xs: '32px', md: '40px' },
          }}
        >
          {[
            {
              title: 'Бесплатная доставка',
              desc: 'от 5 000 ₽ по всей России',
              icon: (
                <>
                  <path d="M8 18h32v22H8z" />
                  <path d="M14 18l4-8h12l4 8" />
                  <line x1="20" y1="28" x2="28" y2="28" />
                </>
              ),
            },
            {
              title: 'Подарочная упаковка',
              desc: 'в каждом наборе по умолчанию',
              icon: (
                <>
                  <rect x="8" y="14" width="32" height="26" />
                  <path d="M8 22h32" />
                  <path d="M24 14V8M16 14l-2-6M32 14l2-6" />
                </>
              ),
            },
            {
              title: 'Личный сценарий',
              desc: 'в каждом наборе — свой вечер',
              icon: (
                <>
                  <circle cx="24" cy="20" r="10" />
                  <path d="M14 36l4-8M34 36l-4-8M14 42h20" />
                </>
              ),
            },
            {
              title: 'Гарантия качества',
              desc: 'возврат в течение 14 дней',
              icon: (
                <>
                  <path d="M24 6l16 6v12c0 10-7 17-16 18-9-1-16-8-16-18V12z" />
                  <path d="M18 24l4 4 8-8" />
                </>
              ),
            },
          ].map((item, idx, arr) => (
            <Box
              key={idx}
              sx={{
                textAlign: 'center',
                paddingX: '16px',
                borderRight: {
                  xs:
                    idx === 1 || idx === arr.length - 1
                      ? 'none'
                      : `1px solid rgba(212, 175, 55, 0.2)`,
                  md: idx === arr.length - 1 ? 'none' : `1px solid rgba(212, 175, 55, 0.2)`,
                },
              }}
            >
              <Box
                component="svg"
                viewBox="0 0 48 48"
                fill="none"
                stroke={colors.goldDark}
                strokeWidth="1.2"
                sx={{ width: 56, height: 56, marginBottom: '20px' }}
              >
                {item.icon}
              </Box>
              <Box
                sx={{
                  fontFamily: fonts.serif,
                  fontWeight: 500,
                  fontSize: '1.1rem',
                  color: colors.azureDeep,
                  marginBottom: '8px',
                }}
              >
                {item.title}
              </Box>
              <Box
                sx={{
                  fontFamily: fonts.display,
                  fontStyle: 'italic',
                  fontSize: '0.95rem',
                  color: colors.textMuted,
                }}
              >
                {item.desc}
              </Box>
            </Box>
          ))}
        </Box>
      </Container>
    </Box>
  );
}

// ====== ВСПОМОГАТЕЛЬНЫЕ КОМПОНЕНТЫ ======

/** Слово в заголовке Hero с анимацией всплытия */
function Word({
  children,
  italic,
  bold,
  gold,
  delay = 0,
}: {
  children: React.ReactNode;
  italic?: boolean;
  bold?: boolean;
  gold?: boolean;
  delay?: number;
}) {
  return (
    <Box
      component="span"
      sx={{
        display: 'inline-block',
        opacity: 0,
        transform: 'translateY(40px)',
        animation: `word-up 1s cubic-bezier(0.2, 0.8, 0.2, 1) forwards`,
        animationDelay: `${delay}s`,
        ...(italic && {
          fontFamily: fonts.display,
          fontStyle: 'italic',
          fontWeight: 300,
          color: colors.azureLight,
          marginRight: '0.3em',
        }),
        ...(bold && {
          fontWeight: 500,
          color: colors.ivory,
          letterSpacing: '0.01em',
        }),
        ...(gold && {
          fontWeight: 600,
          background: `linear-gradient(120deg, ${colors.gold} 0%, ${colors.goldShimmer} 40%, ${colors.goldPale} 50%, ${colors.goldShimmer} 60%, ${colors.gold} 100%)`,
          backgroundSize: '200% 100%',
          backgroundClip: 'text',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          animation: `shimmer-text 5s ease-in-out infinite, word-up 1s cubic-bezier(0.2, 0.8, 0.2, 1) forwards`,
          animationDelay: `0s, ${delay}s`,
        }),
      }}
    >
      {children}
    </Box>
  );
}

/** Фон Hero: созвездие + золотые орбы */
function HeroBackground() {
  return (
    <Box
      sx={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
        pointerEvents: 'none',
      }}
    >
      {/* Золотое гало */}
      <Box
        sx={{
          position: 'absolute',
          width: 600,
          height: 600,
          borderRadius: '50%',
          background:
            'radial-gradient(circle, rgba(212, 175, 55, 0.18) 0%, transparent 60%)',
          top: -100,
          right: -150,
          animation: 'float-orb 12s ease-in-out infinite',
        }}
      />
      {/* Бирюзовое гало */}
      <Box
        sx={{
          position: 'absolute',
          width: 400,
          height: 400,
          borderRadius: '50%',
          background:
            'radial-gradient(circle, rgba(91, 175, 181, 0.25) 0%, transparent 60%)',
          bottom: -80,
          left: '10%',
          animation: 'float-orb 14s ease-in-out infinite reverse',
        }}
      />
      {/* SVG: созвездие */}
      <Box
        component="svg"
        viewBox="0 0 1400 900"
        preserveAspectRatio="xMidYMid slice"
        sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
      >
        <g stroke="rgba(212,175,55,0.25)" strokeWidth="0.5" fill="none">
          <circle cx="200" cy="180" r="120" />
          <circle cx="200" cy="180" r="80" />
          <circle cx="1180" cy="700" r="180" />
          <circle cx="1180" cy="700" r="120" />
        </g>
        <g fill="rgba(245,220,149,0.55)">
          {[
            [180, 150, 1.2],
            [320, 80, 1.5],
            [450, 220, 1],
            [580, 100, 1.8],
            [720, 160, 1.2],
            [900, 80, 1],
            [1050, 230, 1.5],
            [1280, 120, 1],
            [100, 540, 1.5],
            [280, 680, 1],
            [450, 780, 1.2],
            [650, 650, 1],
            [850, 780, 1.5],
            [1000, 540, 1],
            [1300, 650, 1.2],
          ].map(([cx, cy, r], i) => (
            <circle key={i} cx={cx} cy={cy} r={r} />
          ))}
        </g>
        <g stroke="rgba(212,175,55,0.18)" strokeWidth="0.6" fill="none">
          <path d="M 0 450 Q 350 300, 700 450 T 1400 450" />
          <path d="M 0 480 Q 350 380, 700 480 T 1400 480" opacity="0.5" />
        </g>
      </Box>
    </Box>
  );
}

/** Карточка категории на главной */
function CategoryCard({
  num,
  name,
  desc,
  slug,
  type,
}: {
  num: string;
  name: string;
  desc: string;
  slug: string;
  type: string;
}) {
  return (
    <Box
      component={RouterLink}
      to={`/catalog?category=${slug}`}
      className="cat-card"
      sx={{
        position: 'relative',
        aspectRatio: '3 / 4',
        overflow: 'hidden',
        cursor: 'pointer',
        textDecoration: 'none',
        transition: 'transform 0.5s ease',
        '&:hover': { transform: 'translateY(-6px)' },
        '&::after': {
          content: '""',
          position: 'absolute',
          inset: 0,
          border: '1px solid transparent',
          transition: 'all 0.4s ease',
          pointerEvents: 'none',
          zIndex: 3,
        },
        '&:hover::after': {
          borderColor: colors.gold,
          inset: '12px',
        },
      }}
    >
      {/* Фон тематический */}
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          transition: 'transform 0.8s ease',
          '.cat-card:hover &': { transform: 'scale(1.06)' },
          ...categoryBg(type),
        }}
      />

      {/* SVG иллюстрация */}
      <CategoryIllustration type={type} />

      {/* Большая цифра */}
      <Box
        sx={{
          position: 'absolute',
          top: '28px',
          left: '28px',
          fontFamily: fonts.serif,
          fontStyle: 'italic',
          fontWeight: 300,
          fontSize: '5rem',
          lineHeight: 1,
          color: 'rgba(212, 175, 55, 0.35)',
          zIndex: 2,
        }}
      >
        {num}
      </Box>

      {/* Контент снизу */}
      <Box
        sx={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          padding: '36px 32px',
          color: colors.ivory,
          zIndex: 2,
          background:
            'linear-gradient(to top, rgba(15, 52, 56, 0.85) 0%, rgba(15, 52, 56, 0.4) 60%, transparent 100%)',
        }}
      >
        <Box
          sx={{
            fontFamily: fonts.serif,
            fontWeight: 500,
            fontSize: '1.85rem',
            marginBottom: '8px',
            letterSpacing: '0.01em',
          }}
        >
          {name}
        </Box>
        <Box
          sx={{
            fontFamily: fonts.display,
            fontStyle: 'italic',
            fontSize: '1rem',
            color: 'rgba(250, 247, 240, 0.8)',
            marginBottom: '24px',
          }}
        >
          {desc}
        </Box>
        <Box
          sx={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '12px',
            fontFamily: fonts.mono,
            fontSize: '0.7rem',
            letterSpacing: '0.25em',
            textTransform: 'uppercase',
            color: colors.goldShimmer,
            paddingBottom: '4px',
            borderBottom: `1px solid ${colors.gold}`,
            transition: 'gap 0.3s ease',
            '.cat-card:hover &': { gap: '18px' },
          }}
        >
          Смотреть наборы →
        </Box>
      </Box>
    </Box>
  );
}

/** Тематический градиент карточки */
function categoryBg(type: string) {
  switch (type) {
    case 'cinema':
      return {
        background: `radial-gradient(ellipse at 30% 20%, rgba(212, 175, 55, 0.18) 0%, transparent 50%),
                     linear-gradient(160deg, ${colors.azureNight} 0%, ${colors.azureDeep} 60%, #051F22 100%)`,
      };
    case 'dinner':
      return {
        background: `radial-gradient(ellipse at 70% 30%, rgba(212, 175, 55, 0.25) 0%, transparent 55%),
                     linear-gradient(160deg, #4A1A2E 0%, ${colors.azureDeep} 100%)`,
      };
    case 'games':
      return {
        background: `radial-gradient(ellipse at 50% 80%, rgba(91, 175, 181, 0.3) 0%, transparent 60%),
                     linear-gradient(160deg, ${colors.azureDark} 0%, ${colors.azureNight} 100%)`,
      };
    default:
      return {
        background: `linear-gradient(135deg, ${colors.azure} 0%, ${colors.azureDark} 100%)`,
      };
  }
}

/** Угадываем тип категории по slug или названию (для тематического оформления) */
function categoryType(input: string): 'cinema' | 'dinner' | 'games' {
  const s = input.toLowerCase();
  if (s.includes('kino') || s.includes('cinema') || s.includes('film') || s.includes('кино'))
    return 'cinema';
  if (
    s.includes('roman') ||
    s.includes('dinner') ||
    s.includes('uzhin') ||
    s.includes('роман') ||
    s.includes('ужин')
  )
    return 'dinner';
  if (
    s.includes('semej') ||
    s.includes('family') ||
    s.includes('game') ||
    s.includes('igr') ||
    s.includes('семей') ||
    s.includes('игр')
  )
    return 'games';
  return 'cinema';
}

/** Дефолтный tagline по slug, если у категории нет описания */
function categoryTagline(slug: string): string {
  const t = categoryType(slug);
  if (t === 'cinema') return 'Премьеры, попкорн, плед на двоих';
  if (t === 'dinner') return 'Свечи, сценарий, момент только для двоих';
  return 'Смех, истории и весь вечер вместе';
}

/** Карточка избранного товара */
function FeaturedCard({ num, set }: { num: string; set: GiftSetSummary }) {
  return (
    <Box
      component={RouterLink}
      to={`/sets/${set.slug}`}
      sx={{
        backgroundColor: colors.paper,
        textDecoration: 'none',
        color: 'inherit',
        overflow: 'hidden',
        cursor: 'pointer',
        transition: 'all 0.4s ease',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        '&:hover': {
          transform: 'translateY(-4px)',
          boxShadow: '0 24px 60px rgba(28, 40, 51, 0.12)',
        },
        '&:hover .prod-meta': {
          backgroundColor: 'rgba(15, 52, 56, 0.85)',
        },
      }}
    >
      <Box sx={{ position: 'relative', aspectRatio: '4 / 5' }}>
        {set.image_url ? (
          <Box
            sx={{
              position: 'absolute',
              inset: 0,
              backgroundImage: `url(${set.image_url})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          />
        ) : (
          <PremiumPlaceholder name={set.name} categorySlug={categoryType(set.category_name)} height="100%" />
        )}
        <Box
          className="prod-meta"
          sx={{
            position: 'absolute',
            top: 16,
            left: 16,
            fontFamily: fonts.mono,
            fontSize: '0.6rem',
            letterSpacing: '0.25em',
            color: colors.goldShimmer,
            textTransform: 'uppercase',
            backgroundColor: 'rgba(15, 52, 56, 0.6)',
            padding: '6px 10px',
            backdropFilter: 'blur(8px)',
            transition: 'background-color 0.3s',
            zIndex: 1,
          }}
        >
          № {num} / {set.category_name}
        </Box>
      </Box>

      <Box sx={{ padding: '28px 24px', borderTop: `1px solid ${colors.cream}` }}>
        <Box
          sx={{
            fontFamily: fonts.mono,
            fontSize: '0.65rem',
            letterSpacing: '0.25em',
            color: colors.goldDark,
            textTransform: 'uppercase',
            marginBottom: '8px',
          }}
        >
          {set.category_name}
        </Box>
        <Typography
          sx={{
            fontFamily: fonts.serif,
            fontWeight: 500,
            fontSize: '1.3rem',
            color: colors.azureDeep,
            marginBottom: '12px',
          }}
        >
          {set.name}
        </Typography>
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginTop: '16px',
            paddingTop: '16px',
            borderTop: `1px solid ${colors.cream}`,
          }}
        >
          <Box
            sx={{
              fontFamily: fonts.serif,
              fontWeight: 500,
              fontSize: '1.4rem',
              color: colors.azureDeep,
            }}
          >
            {formatPrice(set.price).replace('₽', '')}
            <Box
              component="span"
              sx={{
                fontFamily: fonts.display,
                fontStyle: 'italic',
                fontWeight: 300,
                color: colors.goldDark,
                marginLeft: '4px',
              }}
            >
              ₽
            </Box>
          </Box>
          <Box
            component="span"
            sx={{
              fontFamily: fonts.mono,
              fontSize: '0.65rem',
              letterSpacing: '0.2em',
              textTransform: 'uppercase',
              color: colors.azureDark,
              borderBottom: `1px solid ${colors.azureDark}`,
              paddingBottom: '2px',
            }}
          >
            Подробнее →
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
