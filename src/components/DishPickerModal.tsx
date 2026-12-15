import React, { useMemo, useState } from 'react';
import { Leaf, Moon, Plus, Search, X } from 'lucide-react';
import { MEAL_SLOTS } from '../data/calendarDays';
import { DISH_IMAGE_PRESETS, DISH_IMAGES } from '../data/dishBank';
import {
  Dish,
  DishCategory,
  DishStyleTag,
  IngredientItem,
  MealSlotKey,
} from '../types/planner';

interface DishPickerModalProps {
  slot: MealSlotKey;
  isPureVeg: boolean;
  vegReasonLabel: string;
  allDishes: Dish[];
  onSelectDish: (dish: Dish) => void;
  onAddCustomDish: (dish: Dish) => void;
  onClose: () => void;
}

const STYLE_FILTERS: { key: DishStyleTag | 'all'; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'dosa_idli', label: 'Dosa & Idli' },
  { key: 'meals', label: 'Meals' },
  { key: 'pongal_variety', label: 'Pongal & Rice' },
  { key: 'biryani', label: 'Biryani' },
  { key: 'high_protein', label: 'High Protein' },
];

export const DishPickerModal: React.FC<DishPickerModalProps> = ({
  slot,
  isPureVeg,
  vegReasonLabel,
  allDishes,
  onSelectDish,
  onAddCustomDish,
  onClose,
}) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [search, setSearch] = useState('');
  const [styleFilter, setStyleFilter] = useState<DishStyleTag | 'all'>('all');

  const [nameEn, setNameEn] = useState('');
  const [nameTa, setNameTa] = useState('');
  const [category, setCategory] = useState<DishCategory>('veg');
  const [imageUrl, setImageUrl] = useState<string>(DISH_IMAGES.dosa);
  const [calories, setCalories] = useState('450');
  const [proteinG, setProteinG] = useState('18');
  const [noteEn, setNoteEn] = useState('');
  const [prepEn, setPrepEn] = useState('');
  const [ingredientsText, setIngredientsText] = useState('');

  const slotMeta = MEAL_SLOTS.find((m) => m.key === slot)!;

  const slotDishes = useMemo(
    () =>
      allDishes.filter(
        (d) => d.slot === slot && !(isPureVeg && d.category === 'non_veg')
      ),
    [allDishes, slot, isPureVeg]
  );

  const availableStyleFilters = useMemo(
    () =>
      STYLE_FILTERS.filter(
        (f) => f.key === 'all' || slotDishes.some((d) => d.styleTag === f.key)
      ),
    [slotDishes]
  );

  const filteredDishes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return slotDishes.filter((dish) => {
      if (styleFilter !== 'all' && dish.styleTag !== styleFilter) return false;
      if (!q) return true;
      return (
        dish.nameEn.toLowerCase().includes(q) ||
        dish.nameTa.toLowerCase().includes(q) ||
        dish.defaultNoteEn.toLowerCase().includes(q)
      );
    });
  }, [slotDishes, styleFilter, search]);

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameEn.trim()) return;

    const enforcedCategory: DishCategory = isPureVeg ? 'veg' : category;
    const ingredients: IngredientItem[] = ingredientsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((itemName, idx) => ({
        id: `custom-ing-${Date.now()}-${idx}`,
        nameEn: itemName,
        nameTa: itemName,
        quantityHint: '',
        aisle: enforcedCategory === 'non_veg' ? 'protein_nonveg' : 'produce',
      }));

    const newDish: Dish = {
      id: `custom-${slot}-${Date.now()}`,
      nameEn: nameEn.trim(),
      nameTa: nameTa.trim() || nameEn.trim(),
      slot,
      category: enforcedCategory,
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

    onAddCustomDish(newDish);
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Pick ${slotMeta.labelEn}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-sheet">
        <div className="modal-header">
          <h3>
            {slotMeta.emoji} {slotMeta.labelEn} ({slotMeta.labelTa})
          </h3>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={20} />
          </button>
        </div>

        <div className="modal-body">
          {isPureVeg && (
            <div className="guardrail-notice">
              <Leaf size={16} />
              <span>Pure Veg ({vegReasonLabel}) — Non-veg dishes hidden.</span>
            </div>
          )}

          {!showAddForm ? (
            <>
              <div className="picker-controls">
                <div className="search-wrap">
                  <Search size={16} />
                  <input
                    type="search"
                    className="search-input"
                    placeholder="Search dosa, pongal, meals, biryani..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setShowAddForm(true)}
                >
                  <Plus size={15} /> New Dish
                </button>
              </div>

              {availableStyleFilters.length > 2 && (
                <div className="veg-chips-grid">
                  {availableStyleFilters.map((f) => (
                    <button
                      key={f.key}
                      type="button"
                      className={`veg-chip btn-sm ${styleFilter === f.key ? 'active' : ''}`}
                      onClick={() => setStyleFilter(f.key)}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {filteredDishes.length === 0 ? (
                  <div className="empty-state">
                    No matching dishes. Tap <strong>New Dish</strong> to add one!
                  </div>
                ) : (
                  filteredDishes.map((dish) => (
                    <button
                      key={dish.id}
                      type="button"
                      className="dish-option-card"
                      onClick={() => onSelectDish(dish)}
                    >
                      <div className="picker-visual-row">
                        <img
                          src={dish.imageUrl || DISH_IMAGES.meals}
                          alt={dish.nameEn}
                          className="dish-thumb"
                          loading="lazy"
                        />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div className="dish-title-row" style={{ width: '100%' }}>
                            <div>
                              <div className="dish-name-en">{dish.nameEn}</div>
                              {dish.nameTa !== dish.nameEn && (
                                <div className="dish-name-ta">{dish.nameTa}</div>
                              )}
                            </div>
                            <span className={`diet-badge ${dish.category}`}>
                              {dish.category === 'veg' ? '🟢 Veg' : '🔴 Non-Veg'}
                            </span>
                          </div>
                          <div className="dish-macro-pill-row">
                            <span className="macro-chip">
                              {dish.calories} kcal • {dish.proteinG}g protein
                            </span>
                          </div>
                          <div className="dish-option-meta">{dish.defaultNoteEn}</div>
                          {dish.defaultPrepEn && (
                            <span className="prep-pill" style={{ marginTop: '4px' }}>
                              <Moon size={12} /> {dish.defaultPrepEn}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </>
          ) : (
            <form
              onSubmit={handleCreateCustom}
              style={{ display: 'flex', flexDirection: 'column', gap: '11px' }}
            >
              <div className="form-field">
                <label htmlFor="picker-name-en">South Indian Dish Name (English) *</label>
                <input
                  id="picker-name-en"
                  type="text"
                  required
                  className="inline-input"
                  value={nameEn}
                  onChange={(e) => setNameEn(e.target.value)}
                  placeholder="e.g., 2 Kambu Dosas with Tomato Chutney"
                />
              </div>

              <div className="form-field">
                <label htmlFor="picker-name-ta">Tamil Name (Optional)</label>
                <input
                  id="picker-name-ta"
                  type="text"
                  className="inline-input"
                  value={nameTa}
                  onChange={(e) => setNameTa(e.target.value)}
                  placeholder="எ.கா., 2 கம்பு தோசை + தக்காளி சட்னி"
                />
              </div>

              <div className="form-field">
                <label>Photo Style</label>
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
                  <label htmlFor="picker-kcal">Approx Calories (kcal)</label>
                  <input
                    id="picker-kcal"
                    type="number"
                    min={0}
                    className="inline-input"
                    value={calories}
                    onChange={(e) => setCalories(e.target.value)}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="picker-pro">Approx Protein (g)</label>
                  <input
                    id="picker-pro"
                    type="number"
                    min={0}
                    className="inline-input"
                    value={proteinG}
                    onChange={(e) => setProteinG(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-field">
                <label>Veg / Non-Veg</label>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    type="button"
                    className={`veg-chip ${
                      (isPureVeg ? 'veg' : category) === 'veg' ? 'active' : ''
                    }`}
                    onClick={() => setCategory('veg')}
                  >
                    🟢 Veg
                  </button>
                  <button
                    type="button"
                    disabled={isPureVeg}
                    className={`veg-chip ${
                      !isPureVeg && category === 'non_veg' ? 'active' : ''
                    }`}
                    style={
                      isPureVeg
                        ? { opacity: 0.45, cursor: 'not-allowed' }
                        : !isPureVeg && category === 'non_veg'
                          ? { background: '#b91c1c', borderColor: '#b91c1c', color: '#fff' }
                          : undefined
                    }
                    onClick={() => {
                      if (!isPureVeg) setCategory('non_veg');
                    }}
                  >
                    🔴 Non-Veg
                  </button>
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="picker-note">Cooking Note for Amma</label>
                <input
                  id="picker-note"
                  type="text"
                  className="inline-input"
                  value={noteEn}
                  onChange={(e) => setNoteEn(e.target.value)}
                  placeholder="e.g., Minimal oil, skip coconut"
                />
              </div>

              <div className="form-field">
                <label htmlFor="picker-prep">Night-Before Soak Reminder (Optional)</label>
                <input
                  id="picker-prep"
                  type="text"
                  className="inline-input"
                  value={prepEn}
                  onChange={(e) => setPrepEn(e.target.value)}
                  placeholder="e.g., Soak kambu tonight"
                />
              </div>

              <div className="form-field">
                <label htmlFor="picker-ing">Ingredients (comma-separated, optional)</label>
                <input
                  id="picker-ing"
                  type="text"
                  className="inline-input"
                  value={ingredientsText}
                  onChange={(e) => setIngredientsText(e.target.value)}
                  placeholder="e.g., Pearl millet, Tomato"
                />
              </div>

              <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setShowAddForm(false)}
                >
                  Back to List
                </button>
                <button type="submit" className="btn btn-primary btn-sm">
                  Save to Dish Bank &amp; Add
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
