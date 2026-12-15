import React, { useMemo, useState } from 'react';
import { Edit3, Plus, Search, Trash2, UtensilsCrossed } from 'lucide-react';
import { MEAL_SLOTS } from '../data/calendarDays';
import { DISH_IMAGE_PRESETS, DISH_IMAGES } from '../data/dishBank';
import { Dish, DishCategory, IngredientItem, MealSlotKey } from '../types/planner';

interface DishBankViewProps {
  builtInDishes: Dish[];
  customDishes: Dish[];
  onAddDish: (dish: Dish) => void;
  onUpdateDish: (dish: Dish) => void;
  onDeleteDish: (dishId: string) => void;
}

export const DishBankView: React.FC<DishBankViewProps> = ({
  builtInDishes,
  customDishes,
  onAddDish,
  onUpdateDish,
  onDeleteDish,
}) => {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [slotFilter, setSlotFilter] = useState<MealSlotKey | 'all'>('all');
  const [search, setSearch] = useState('');

  const [nameEn, setNameEn] = useState('');
  const [nameTa, setNameTa] = useState('');
  const [slot, setSlot] = useState<MealSlotKey>('breakfast');
  const [category, setCategory] = useState<DishCategory>('veg');
  const [imageUrl, setImageUrl] = useState<string>(DISH_IMAGES.dosa);
  const [calories, setCalories] = useState('450');
  const [proteinG, setProteinG] = useState('18');
  const [noteEn, setNoteEn] = useState('');
  const [prepEn, setPrepEn] = useState('');
  const [ingredientsText, setIngredientsText] = useState('');

  const resetForm = () => {
    setEditingId(null);
    setNameEn('');
    setNameTa('');
    setSlot('breakfast');
    setCategory('veg');
    setImageUrl(DISH_IMAGES.dosa);
    setCalories('450');
    setProteinG('18');
    setNoteEn('');
    setPrepEn('');
    setIngredientsText('');
    setShowForm(false);
  };

  const startEdit = (dish: Dish) => {
    setEditingId(dish.id);
    setNameEn(dish.nameEn);
    setNameTa(dish.nameTa === dish.nameEn ? '' : dish.nameTa);
    setSlot(dish.slot);
    setCategory(dish.category);
    setImageUrl(dish.imageUrl || DISH_IMAGES.meals);
    setCalories(String(dish.calories ?? 450));
    setProteinG(String(dish.proteinG ?? 18));
    setNoteEn(dish.defaultNoteEn);
    setPrepEn(dish.defaultPrepEn ?? '');
    setIngredientsText(dish.ingredients.map((i) => i.nameEn).join(', '));
    setShowForm(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameEn.trim()) return;

    const ingredients: IngredientItem[] = ingredientsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((item, idx) => ({
        id: `custom-ing-${Date.now()}-${idx}`,
        nameEn: item,
        nameTa: item,
        quantityHint: '',
        aisle: category === 'non_veg' ? 'protein_nonveg' : 'produce',
      }));

    const dishObj: Dish = {
      id: editingId ?? `custom-${slot}-${Date.now()}`,
      nameEn: nameEn.trim(),
      nameTa: nameTa.trim() || nameEn.trim(),
      slot,
      category,
      imageUrl,
      calories: Math.max(0, Number(calories) || 400),
      proteinG: Math.max(0, Number(proteinG) || 15),
      defaultNoteEn: noteEn.trim() || 'Use minimal oil and controlled portion.',
      defaultNoteTa: noteEn.trim(),
      defaultPrepEn: prepEn.trim() || undefined,
      defaultPrepTa: prepEn.trim() || undefined,
      ingredients,
      isCustom: true,
    };

    if (editingId) {
      onUpdateDish(dishObj);
    } else {
      onAddDish(dishObj);
    }
    resetForm();
  };

  const allDishes = useMemo(
    () => [...customDishes, ...builtInDishes],
    [customDishes, builtInDishes]
  );

  const visibleDishes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allDishes.filter((d) => {
      if (slotFilter !== 'all' && d.slot !== slotFilter) return false;
      if (!q) return true;
      return (
        d.nameEn.toLowerCase().includes(q) ||
        d.nameTa.toLowerCase().includes(q) ||
        d.defaultNoteEn.toLowerCase().includes(q)
      );
    });
  }, [allDishes, slotFilter, search]);

  return (
    <div className="prep-view">
      <section className="prep-card">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            flexWrap: 'wrap',
          }}
        >
          <div>
            <h2 style={{ fontSize: '1.15rem', fontWeight: 800, margin: 0 }}>
              <UtensilsCrossed
                size={18}
                style={{ verticalAlign: 'text-bottom', marginRight: '6px' }}
              />
              South Indian Dish Bank ({allDishes.length})
            </h2>
            <p style={{ margin: '2px 0 0', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
              Add your home South Indian dishes for instant 1-tap meal planning &amp; Auto-Fill.
            </p>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => {
              if (showForm) resetForm();
              else setShowForm(true);
            }}
          >
            <Plus size={16} />
            {showForm ? 'Close Form' : 'Add South Indian Dish'}
          </button>
        </div>

        {showForm && (
          <form
            onSubmit={handleSubmit}
            style={{
              marginTop: '14px',
              paddingTop: '14px',
              borderTop: '1px solid var(--border-warm)',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <div className="form-grid-2">
              <div className="form-field">
                <label htmlFor="bank-name-en">Dish Name (English) *</label>
                <input
                  id="bank-name-en"
                  type="text"
                  required
                  className="inline-input"
                  value={nameEn}
                  onChange={(e) => setNameEn(e.target.value)}
                  placeholder="e.g., 2 Kambu Dosas + Tomato Chutney"
                />
              </div>
              <div className="form-field">
                <label htmlFor="bank-name-ta">Tamil Name (Optional)</label>
                <input
                  id="bank-name-ta"
                  type="text"
                  className="inline-input"
                  value={nameTa}
                  onChange={(e) => setNameTa(e.target.value)}
                  placeholder="எ.கா., 2 கம்பு தோசை + தக்காளி சட்னி"
                />
              </div>
            </div>

            <div className="form-field">
              <label>Photo Thumbnail</label>
              <div className="image-preset-grid">
                {DISH_IMAGE_PRESETS.map((preset) => (
                  <button
                    key={preset.url}
                    type="button"
                    className={`image-preset-btn ${imageUrl === preset.url ? 'active' : ''}`}
                    onClick={() => setImageUrl(preset.url)}
                  >
                    <img src={preset.url} alt={preset.label} />
                    <span>{preset.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="form-grid-2">
              <div className="form-field">
                <label htmlFor="bank-slot">Meal Slot</label>
                <select
                  id="bank-slot"
                  className="inline-input"
                  value={slot}
                  onChange={(e) => setSlot(e.target.value as MealSlotKey)}
                >
                  {MEAL_SLOTS.map((m) => (
                    <option key={m.key} value={m.key}>
                      {m.emoji} {m.labelEn} ({m.labelTa})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label>Veg / Non-Veg</label>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    type="button"
                    className={`veg-chip ${category === 'veg' ? 'active' : ''}`}
                    onClick={() => setCategory('veg')}
                  >
                    🟢 Veg
                  </button>
                  <button
                    type="button"
                    className={`veg-chip ${category === 'non_veg' ? 'active' : ''}`}
                    style={
                      category === 'non_veg'
                        ? { background: '#b91c1c', borderColor: '#b91c1c', color: '#fff' }
                        : undefined
                    }
                    onClick={() => setCategory('non_veg')}
                  >
                    🔴 Non-Veg
                  </button>
                </div>
              </div>
            </div>

            <div className="form-grid-2">
              <div className="form-field">
                <label htmlFor="bank-kcal">Approx Calories (kcal)</label>
                <input
                  id="bank-kcal"
                  type="number"
                  min={0}
                  className="inline-input"
                  value={calories}
                  onChange={(e) => setCalories(e.target.value)}
                />
              </div>
              <div className="form-field">
                <label htmlFor="bank-pro">Approx Protein (g)</label>
                <input
                  id="bank-pro"
                  type="number"
                  min={0}
                  className="inline-input"
                  value={proteinG}
                  onChange={(e) => setProteinG(e.target.value)}
                />
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="bank-note">Cooking &amp; Portion Note for Mom</label>
              <input
                id="bank-note"
                type="text"
                className="inline-input"
                value={noteEn}
                onChange={(e) => setNoteEn(e.target.value)}
                placeholder="e.g., Very little oil, skip coconut"
              />
            </div>

            <div className="form-grid-2">
              <div className="form-field">
                <label htmlFor="bank-prep">Night-Before Soak Reminder (Optional)</label>
                <input
                  id="bank-prep"
                  type="text"
                  className="inline-input"
                  value={prepEn}
                  onChange={(e) => setPrepEn(e.target.value)}
                  placeholder="e.g., Soak kambu tonight"
                />
              </div>
              <div className="form-field">
                <label htmlFor="bank-ingredients">Ingredients (comma-separated, optional)</label>
                <input
                  id="bank-ingredients"
                  type="text"
                  className="inline-input"
                  value={ingredientsText}
                  onChange={(e) => setIngredientsText(e.target.value)}
                  placeholder="e.g., Pearl millet, Tomato, Shallots"
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button type="button" className="btn btn-outline btn-sm" onClick={resetForm}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary btn-sm">
                {editingId ? 'Save Dish Changes' : 'Save to Dish Bank'}
              </button>
            </div>
          </form>
        )}
      </section>

      <section className="prep-card">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '14px' }}>
          <div className="search-wrap">
            <Search size={16} />
            <input
              type="search"
              className="search-input"
              placeholder="Search dishes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="veg-chips-grid">
            <button
              type="button"
              className={`veg-chip btn-sm ${slotFilter === 'all' ? 'active' : ''}`}
              onClick={() => setSlotFilter('all')}
            >
              All ({allDishes.length})
            </button>
            {MEAL_SLOTS.map((m) => (
              <button
                key={m.key}
                type="button"
                className={`veg-chip btn-sm ${slotFilter === m.key ? 'active' : ''}`}
                onClick={() => setSlotFilter(m.key)}
              >
                {m.emoji} {m.labelEn}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {visibleDishes.map((dish) => {
            const slotMeta = MEAL_SLOTS.find((m) => m.key === dish.slot)!;
            return (
              <div
                key={dish.id}
                className="meal-slot-card compact-slot"
                style={{ padding: '11px 13px' }}
              >
                <div className="picker-visual-row">
                  <img
                    src={dish.imageUrl || DISH_IMAGES.meals}
                    alt={dish.nameEn}
                    className="dish-thumb"
                    loading="lazy"
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="dish-title-row">
                      <div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-soft)', fontWeight: 700 }}>
                          {slotMeta.emoji} {slotMeta.labelEn}
                          {dish.isCustom ? ' • Custom' : ''}
                        </div>
                        <div className="dish-name-en" style={{ fontSize: '0.96rem' }}>
                          {dish.nameEn}
                        </div>
                        {dish.nameTa !== dish.nameEn && (
                          <div className="dish-name-ta" style={{ fontSize: '0.84rem' }}>
                            {dish.nameTa}
                          </div>
                        )}
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
                        <span className={`diet-badge ${dish.category}`}>
                          {dish.category === 'veg' ? '🟢 Veg' : '🔴 Non-Veg'}
                        </span>
                        {dish.isCustom && (
                          <div style={{ display: 'flex', gap: '4px' }}>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => startEdit(dish)}
                              aria-label={`Edit ${dish.nameEn}`}
                            >
                              <Edit3 size={14} />
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => onDeleteDish(dish.id)}
                              aria-label={`Delete ${dish.nameEn}`}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="dish-macro-pill-row">
                      <span className="macro-chip">
                        {dish.calories} kcal • {dish.proteinG}g protein
                      </span>
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '3px' }}>
                      {dish.defaultNoteEn}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
