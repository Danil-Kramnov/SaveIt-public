import React, { useState, useEffect } from 'react';
import { budgetAPI, categoryAPI } from '../services/api';
import { PlusCircle, Trash2, Edit2, Target, GripVertical } from 'lucide-react';
import Header from '../components/Header';
import { formatCurrency } from '../utils/currency';
import { useAuth } from '../context/AuthContext';
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

// Sortable budget component for drag-and-drop
const SortableBudget = ({ budget, onEdit, onDelete, formatAmount }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: budget.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const percentage = (budget.spent / budget.amount) * 100;
  const status = percentage > 100 ? 'danger' : percentage >= 75 ? 'warning' : 'good';

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6 ${isDragging ? 'border-2 border-blue-500' : ''}`}
    >
      <div className="flex justify-between items-start mb-4">
        <div className="flex items-center gap-3 flex-1">
          <div
            {...attributes}
            {...listeners}
            className="cursor-grab active:cursor-grabbing text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300"
          >
            <GripVertical size={20} />
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100">{budget.category}</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {formatAmount(budget.spent)} of {formatAmount(budget.amount)}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => onEdit(budget)}
            className="p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg"
          >
            <Edit2 size={18} />
          </button>
          <button
            onClick={() => onDelete(budget.id)}
            className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg"
          >
            <Trash2 size={18} />
          </button>
        </div>
      </div>

      {/* Progress bar */}
      <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-3 mb-3">
        <div
          className={`h-3 rounded-full ${
            status === 'danger' ? 'bg-red-500' :
            status === 'warning' ? 'bg-yellow-500' : 'bg-green-500'
          }`}
          style={{ width: `${Math.min(percentage, 100)}%` }}
        />
      </div>

      <div className="flex justify-between text-sm">
        <span className="text-gray-600 dark:text-gray-400">
          Used: {percentage.toFixed(1)}%
        </span>
        <span className="text-green-600 font-semibold">
          Remaining: {formatAmount(budget.amount - budget.spent)}
        </span>
      </div>
    </div>
  );
};

const BudgetsPage = () => {
  const { user } = useAuth();
  const userCurrency = user?.currency || 'EUR';
  const [budgets, setBudgets] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingBudget, setEditingBudget] = useState(null);
  
  // Form state for new/edit budget
  const [formData, setFormData] = useState({
    category: 'Food',
    amount: '',
    period: 'monthly'
  });

  const [categories, setCategories] = useState([]);

  // Drag-and-drop sensors
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 } // Prevent accidental drags
    })
  );

  // Load budgets on mount
  useEffect(() => {
    fetchBudgets();
    fetchCategories();
  }, []);

  const fetchBudgets = async () => {
    try {
      const response = await budgetAPI.getAll();
      setBudgets(response.data);
    } catch (error) {
      console.error('Failed to load budgets:', error);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await categoryAPI.getAll();
      setCategories(response.data.map(c => c.name));
    } catch (err) {
      console.error('Error fetching categories:', err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingBudget) {
        // Update existing budget
        await budgetAPI.update(editingBudget.id, formData);
      } else {
        // Create new budget
        await budgetAPI.create(formData);
      }
      
      // Reset form and reload budgets
      setFormData({ category: 'Food', amount: '', period: 'monthly' });
      setShowForm(false);
      setEditingBudget(null);
      fetchBudgets();
    } catch (error) {
      console.error('Failed to save budget:', error);
    }
  };

  const handleEdit = (budget) => {
    setEditingBudget(budget);
    setFormData({
      category: budget.category,
      amount: budget.amount,
      period: budget.period
    });
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this budget?')) return;

    try {
      await budgetAPI.delete(id);
      fetchBudgets();
    } catch (error) {
      console.error('Failed to delete budget:', error);
    }
  };

  const handleDragEnd = async (event) => {
    const { active, over } = event;

    if (!over || active.id === over.id) return;

    const oldIndex = budgets.findIndex(b => b.id === active.id);
    const newIndex = budgets.findIndex(b => b.id === over.id);

    // Optimistic update
    const newBudgets = arrayMove(budgets, oldIndex, newIndex);
    setBudgets(newBudgets);

    // Map budgets to categories for reordering
    try {
      const categoriesResponse = await categoryAPI.getAll();
      const categoriesMap = new Map(
        categoriesResponse.data.map(cat => [cat.name, cat.id])
      );

      // Create reorder array with category IDs
      const reorderedCategories = newBudgets
        .map((budget, index) => ({
          id: categoriesMap.get(budget.category),
          sort_order: index + 1
        }))
        .filter(item => item.id); // Filter out budgets without matching categories

      await categoryAPI.reorder(reorderedCategories);

      // Refresh budgets to get updated order
      fetchBudgets();
    } catch (error) {
      // Revert on error
      setBudgets(budgets);
      console.error('Failed to reorder budgets:', error);
    }
  };

  const formatAmount = (amount) => formatCurrency(amount, userCurrency);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      <Header />
      <div className="max-w-4xl mx-auto p-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-gray-800 dark:text-gray-100">Budget Management</h1>
          <button
            onClick={() => {
              setShowForm(!showForm);
              setEditingBudget(null);
              setFormData({ category: 'Food', amount: '', period: 'monthly' });
            }}
            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            <PlusCircle size={20} />
            New Budget
          </button>
        </div>

        {/* Budget Form */}
        {showForm && (
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6 mb-6">
            <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 mb-4">
              {editingBudget ? 'Edit Budget' : 'Create Budget'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Category
                </label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({...formData, category: e.target.value})}
                  className="w-full px-4 py-3 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-gray-100 rounded-lg"
                  required
                >
                  {categories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Monthly Budget (€)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.amount}
                  onChange={(e) => setFormData({...formData, amount: e.target.value})}
                  className="w-full px-4 py-3 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-gray-100 rounded-lg"
                  placeholder="0.00"
                  required
                />
              </div>

              <div className="flex gap-3">
                <button
                  type="submit"
                  className="flex-1 bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700"
                >
                  {editingBudget ? 'Update Budget' : 'Create Budget'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setEditingBudget(null);
                  }}
                  className="px-6 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 py-3 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Budgets List */}
        {budgets.length === 0 ? (
          <p className="text-center text-gray-500 dark:text-gray-400 py-8">
            No budgets yet. Create one to start tracking your spending!
          </p>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={budgets.map(b => b.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-4">
                {budgets.map(budget => (
                  <SortableBudget
                    key={budget.id}
                    budget={budget}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                    formatAmount={formatAmount}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}
      </div>
    </div>
  );
};

export default BudgetsPage;
