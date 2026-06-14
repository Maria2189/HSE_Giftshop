import { useEffect, useState } from 'react';
import { Link as RouterLink, useSearchParams } from 'react-router-dom';
import { Box, Container, Typography } from '@mui/material';
import { catalogApi } from '../api/catalog';
import type { Category, GiftSetSummary } from '../api/types';
import PremiumPlaceholder from '../components/ui/PremiumPlaceholder';
import SectionHeader from '../components/ui/SectionHeader';
import { formatPrice } from '../utils/format';
import { colors, fonts } from '../theme/theme';

/**
 * CatalogPage — каталог в редакционном стиле.
 *
 * - Сверху Hero-полоса с заголовком в Cormorant + breadcrumbs
 * - Фильтр по категориям в виде пилюль с золотой каймой при выделении
 * - Карточки в сетке 3 колонки на десктопе с тематическими placeholder'ами
 *   и hover lift-эффектом
 */
export default function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeCategory = searchParams.get('category');

  const [categories, setCategories] = useState<Category[]>([]);
  const [sets, setSets] = useState<GiftSetSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    catalogApi.listCategories().then(setCategories);
  }, []);

  useEffect(() => {
    setLoading(true);
    catalogApi
      .listSets(activeCategory || undefined)
      .then(setSets)
      .finally(() => setLoading(false));
  }, [activeCategory]);

  const setCategoryFilter = (slug: string | null) => {
    if (slug) setSearchParams({ category: slug });
    else setSearchParams({});
  };

  const activeName = activeCategory
    ? categories.find((c) => c.slug === activeCategory)?.name
    : null;

  return (
    <Box>
      {/* === Hero-полоса === */}
      <Box
        sx={{
          background: `linear-gradient(180deg, ${colors.cream} 0%, ${colors.ivory} 100%)`,
          paddingY: { xs: '60px', md: '100px' },
          paddingX: { xs: '24px', md: '48px' },
          borderBottom: `1px solid rgba(212, 175, 55, 0.2)`,
        }}
      >
        <Container maxWidth="lg">
          <Box
            sx={{
              fontFamily: fonts.mono,
              fontSize: '0.7rem',
              letterSpacing: '0.3em',
              color: colors.goldDark,
              textTransform: 'uppercase',
              marginBottom: '20px',
            }}
          >
            Главная · Каталог{activeName ? ` · ${activeName}` : ''}
          </Box>
          <Typography
            component="h1"
            sx={{
              fontFamily: fonts.serif,
              fontWeight: 400,
              fontSize: { xs: '2.5rem', md: '4.5rem' },
              lineHeight: 1.05,
              letterSpacing: '-0.01em',
              color: colors.azureDeep,
              marginBottom: '16px',
            }}
          >
            {activeName ? (
              <>
                <Box
                  component="span"
                  sx={{
                    fontFamily: fonts.display,
                    fontStyle: 'italic',
                    fontWeight: 300,
                    color: colors.goldDark,
                  }}
                >
                  Коллекция{' '}
                </Box>
                {activeName}
              </>
            ) : (
              <>
                Каталог{' '}
                <Box
                  component="span"
                  sx={{
                    fontFamily: fonts.display,
                    fontStyle: 'italic',
                    fontWeight: 300,
                    color: colors.goldDark,
                  }}
                >
                  наборов
                </Box>
              </>
            )}
          </Typography>
          <Typography
            sx={{
              fontFamily: fonts.display,
              fontStyle: 'italic',
              fontWeight: 300,
              fontSize: '1.2rem',
              color: colors.textMuted,
              maxWidth: 580,
            }}
          >
            Каждый набор — продуманный сценарий вечера: декорации, реквизит и атмосфера в
            одной коробке.
          </Typography>
        </Container>
      </Box>

      <Container maxWidth="lg" sx={{ paddingY: { xs: '60px', md: '80px' } }}>
        {/* === Фильтр === */}
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '12px',
            marginBottom: '60px',
            alignItems: 'center',
          }}
        >
          <Box
            sx={{
              fontFamily: fonts.mono,
              fontSize: '0.7rem',
              letterSpacing: '0.25em',
              color: colors.textMuted,
              textTransform: 'uppercase',
              marginRight: '16px',
            }}
          >
            Фильтр —
          </Box>
          <FilterPill
            active={!activeCategory}
            onClick={() => setCategoryFilter(null)}
            label="Все наборы"
          />
          {categories.map((cat) => (
            <FilterPill
              key={cat.id}
              active={activeCategory === cat.slug}
              onClick={() => setCategoryFilter(cat.slug)}
              label={cat.name}
            />
          ))}
        </Box>

        {/* === Карточки === */}
        {loading ? (
          <Box sx={{ paddingY: '80px', textAlign: 'center' }}>
            <Typography
              sx={{
                fontFamily: fonts.display,
                fontStyle: 'italic',
                fontSize: '1.1rem',
                color: colors.textMuted,
              }}
            >
              Загружаем коллекцию…
            </Typography>
          </Box>
        ) : sets.length === 0 ? (
          <Box sx={{ paddingY: '80px', textAlign: 'center' }}>
            <Typography
              sx={{
                fontFamily: fonts.display,
                fontStyle: 'italic',
                fontSize: '1.4rem',
                color: colors.textMuted,
                marginBottom: '8px',
              }}
            >
              В этой коллекции пока пусто
            </Typography>
            <Typography sx={{ color: colors.whisper, fontSize: '0.95rem' }}>
              Загляните позже или выберите другую категорию
            </Typography>
          </Box>
        ) : (
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: '1fr',
                sm: 'repeat(2, 1fr)',
                md: 'repeat(3, 1fr)',
              },
              gap: '32px',
            }}
          >
            {sets.map((set, idx) => (
              <CatalogCard key={set.id} set={set} num={`0${(idx % 9) + 1}`} />
            ))}
          </Box>
        )}
      </Container>
    </Box>
  );
}

// ============== Подкомпоненты ==============

function FilterPill({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <Box
      onClick={onClick}
      sx={{
        cursor: 'pointer',
        paddingY: '10px',
        paddingX: '20px',
        fontFamily: fonts.mono,
        fontSize: '0.7rem',
        letterSpacing: '0.18em',
        textTransform: 'uppercase',
        border: active ? `1px solid ${colors.gold}` : `1px solid rgba(45, 122, 127, 0.2)`,
        backgroundColor: active ? 'rgba(212, 175, 55, 0.08)' : 'transparent',
        color: active ? colors.azureDeep : colors.textMuted,
        transition: 'all 0.3s',
        '&:hover': {
          borderColor: colors.gold,
          color: colors.azureDeep,
        },
      }}
    >
      {label}
    </Box>
  );
}

function CatalogCard({ set, num }: { set: GiftSetSummary; num: string }) {
  const categoryType = guessCategoryType(set.category_name);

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
        border: `1px solid ${colors.cream}`,
        '&:hover': {
          transform: 'translateY(-4px)',
          borderColor: colors.gold,
          boxShadow: '0 24px 60px rgba(28, 40, 51, 0.12)',
        },
      }}
    >
      {/* Картинка / placeholder */}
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
          <PremiumPlaceholder name={set.name} categorySlug={categoryType} height="100%" />
        )}

        {/* Метка-номер */}
        <Box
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
            backdropFilter: 'blur(8px)',
            padding: '6px 10px',
          }}
        >
          № {num}
        </Box>

        {/* Бейдж наличия (если нет в наличии) */}
        {set.available === 0 && (
          <Box
            sx={{
              position: 'absolute',
              top: 16,
              right: 16,
              fontFamily: fonts.mono,
              fontSize: '0.6rem',
              letterSpacing: '0.2em',
              textTransform: 'uppercase',
              backgroundColor: 'rgba(28, 40, 51, 0.85)',
              color: colors.ivory,
              padding: '6px 10px',
            }}
          >
            Нет в наличии
          </Box>
        )}
      </Box>

      {/* Текстовая часть */}
      <Box sx={{ padding: '24px', flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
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
            marginBottom: 'auto',
            paddingBottom: '16px',
          }}
        >
          {set.name}
        </Typography>
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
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
            {formatPrice(set.price).replace('₽', '').trim()}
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
          {set.available > 0 && (
            <Box
              sx={{
                fontFamily: fonts.mono,
                fontSize: '0.6rem',
                letterSpacing: '0.2em',
                color: colors.azureDark,
                textTransform: 'uppercase',
              }}
            >
              · {set.available} в наличии
            </Box>
          )}
        </Box>
      </Box>
    </Box>
  );
}

function guessCategoryType(name: string): 'cinema' | 'dinner' | 'games' {
  const s = name.toLowerCase();
  if (s.includes('кино') || s.includes('cinema') || s.includes('film')) return 'cinema';
  if (s.includes('роман') || s.includes('ужин') || s.includes('dinner')) return 'dinner';
  return 'games';
}
