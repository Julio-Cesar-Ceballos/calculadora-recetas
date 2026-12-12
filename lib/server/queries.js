function toNumber(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function toText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function toEnabled(value) {
  if (value === true || value === 1 || value === '1') return true;
  if (value === false || value === 0 || value === '0') return false;
  return Boolean(value);
}

export async function loadBannerData(db, { includeDisabled = false } = {}) {
  // Intentar leer con columnas nuevas
  let bannerResult;
  let hasNewColumns = false;
  try {
    bannerResult = await db.execute({
      sql: `
        SELECT
          title, subtitle, enabled,
          effect_illumination, effect_flicker, effect_pulsate,
          light_primary, light_accent, light_bg, light_text,
          dark_primary, dark_accent, dark_bg, dark_text,
          gradient_color
        FROM banner_settings WHERE id = 1
      `,
      args: []
    });
    hasNewColumns = true;
  } catch (error) {
    // Si falla por columnas faltantes, usar query sin columnas nuevas
    if (error.message?.includes('no such column')) {
      bannerResult = await db.execute({
        sql: `
          SELECT title, subtitle, enabled
          FROM banner_settings WHERE id = 1
        `,
        args: []
      });
    } else {
      throw error;
    }
  }
  const bannerRow = bannerResult.rows[0];

  const where = includeDisabled ? '' : 'WHERE r.enabled = 1';
  const itemsResult = await db.execute({
    sql: `
      SELECT
        r.id,
        r.title,
        r.description,
        r.recipe,
        r.commission_note,
        r.enabled,
        r.sort_order,
        l.id AS link_id,
        l.label AS link_label,
        l.url AS link_url,
        l.kind AS link_kind,
        l.sort_order AS link_sort_order
      FROM recommendations r
      LEFT JOIN recommendation_links l ON l.recommendation_id = r.id
      ${where}
      ORDER BY r.sort_order ASC, r.id ASC, l.sort_order ASC, l.id ASC
    `,
    args: []
  });

  const banner = {
    title: toText(bannerRow?.title) || 'Recomendaciones para ganar comisiones',
    subtitle: toText(bannerRow?.subtitle),
    enabled: bannerRow ? toEnabled(bannerRow.enabled) : true,
    effects: {
      illumination: hasNewColumns ? toEnabled(bannerRow?.effect_illumination) : false,
      flicker: hasNewColumns ? toEnabled(bannerRow?.effect_flicker) : false,
      pulsate: hasNewColumns ? toEnabled(bannerRow?.effect_pulsate) : false
    },
    colors: {
      light: {
        primary: hasNewColumns ? toText(bannerRow?.light_primary) : '',
        accent: hasNewColumns ? toText(bannerRow?.light_accent) : '',
        bg: hasNewColumns ? toText(bannerRow?.light_bg) : '',
        text: hasNewColumns ? toText(bannerRow?.light_text) : ''
      },
      dark: {
        primary: hasNewColumns ? toText(bannerRow?.dark_primary) : '',
        accent: hasNewColumns ? toText(bannerRow?.dark_accent) : '',
        bg: hasNewColumns ? toText(bannerRow?.dark_bg) : '',
        text: hasNewColumns ? toText(bannerRow?.dark_text) : ''
      },
      gradient: hasNewColumns ? toText(bannerRow?.gradient_color) : ''
    }
  };

  const itemsById = new Map();
  for (const row of itemsResult.rows) {
    const id = toNumber(row.id, 0);
    if (!id) continue;

    if (!itemsById.has(id)) {
      itemsById.set(id, {
        id,
        title: toText(row.title),
        description: toText(row.description),
        recipe: toText(row.recipe),
        commission_note: toText(row.commission_note),
        enabled: toEnabled(row.enabled),
        sort_order: toNumber(row.sort_order, 0),
        links: []
      });
    }

    if (row.link_id !== null && row.link_id !== undefined) {
      itemsById.get(id).links.push({
        id: toNumber(row.link_id, 0),
        label: toText(row.link_label),
        url: toText(row.link_url),
        kind: toText(row.link_kind) || 'product',
        sort_order: toNumber(row.link_sort_order, 0)
      });
    }
  }

  return { banner, items: [...itemsById.values()] };
}
