import React, { useEffect, useState } from "react";
import { api } from "../../services/api";
import type { EquipmentItem } from "../../types";

interface EquipmentFormModalProps {
  open: boolean;
  editingItem: EquipmentItem | null; // null => Add mode
  onClose: () => void;
  onSaved: (message: string) => Promise<void>;
}

export const EquipmentFormModal: React.FC<EquipmentFormModalProps> = ({
  open,
  editingItem,
  onClose,
  onSaved,
}) => {
  const isEdit = Boolean(editingItem);

  const [program, setProgram] = useState<"EE" | "CPE" | "ECE">("EE");
  const [itemCode, setItemCode] = useState("");
  const [name, setName] = useState("");
  const [specifications, setSpecifications] = useState("");
  const [stock, setStock] = useState("1");
  const [damaged, setDamaged] = useState("0");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Initialize form whenever modal opens or mode changes
  useEffect(() => {
    if (!open) return;
    setError("");
    if (editingItem) {
      setName(editingItem.name);
      setSpecifications(editingItem.specifications || "");
      setStock(String(editingItem.available_quantity));
      setDamaged(String(editingItem.damaged_quantity));
    } else {
      setProgram("EE");
      setName("");
      setSpecifications("");
      setStock("1");
      setDamaged("0");
      api
        .getNextCode("EE")
        .then((res) => setItemCode(res.next_code))
        .catch(() => setItemCode(""));
    }
  }, [open, editingItem]);

  const handleProgramChange = async (nextProgram: "EE" | "CPE" | "ECE") => {
    setProgram(nextProgram);
    if (!isEdit) {
      try {
        const res = await api.getNextCode(nextProgram);
        setItemCode(res.next_code);
      } catch {
        setItemCode("");
      }
    }
  };

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      if (editingItem) {
        const res = await api.updateEquipment(editingItem.item_code, {
          name: name.trim(),
          specifications: specifications.trim(),
          available_quantity: parseInt(stock, 10),
          damaged_quantity: parseInt(damaged, 10) || 0,
        });
        await onSaved(res.message);
      } else {
        const res = await api.addEquipment({
          program,
          item_code: itemCode.trim(),
          name: name.trim(),
          specifications: specifications.trim(),
          available_quantity: parseInt(stock, 10),
        });
        await onSaved(res.message);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save equipment.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="equipment-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card modal-card--md">
        <div className="modal-header">
          <h3 id="equipment-modal-title">
            {isEdit
              ? `Edit Equipment (${editingItem?.item_code})`
              : "Add New Laboratory Equipment"}
          </h3>
          <button type="button" className="modal-close" aria-label="Close" onClick={onClose}>
            &times;
          </button>
        </div>

        <form className="modal-body" onSubmit={handleSubmit}>
          {!isEdit && (
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="equip-program">
                  Program Sheet <span className="req">*</span>
                </label>
                <select
                  id="equip-program"
                  className="select-input"
                  value={program}
                  onChange={(e) => handleProgramChange(e.target.value as "EE" | "CPE" | "ECE")}
                >
                  <option value="EE">BS EE (EE)</option>
                  <option value="CPE">BSCPE (CPE)</option>
                  <option value="ECE">BS ECE (ECE)</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="equip-code">Item Code (Auto or Custom)</label>
                <input
                  type="text"
                  id="equip-code"
                  className="mono-input"
                  value={itemCode}
                  onChange={(e) => setItemCode(e.target.value)}
                  placeholder="Auto-generated e.g. EE-45"
                />
              </div>
            </div>
          )}

          <div className="form-group">
            <label htmlFor="equip-name">
              Equipment Name <span className="req">*</span>
            </label>
            <input
              type="text"
              id="equip-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Digital Storage Oscilloscope"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="equip-specs">Specifications / Description</label>
            <input
              type="text"
              id="equip-specs"
              value={specifications}
              onChange={(e) => setSpecifications(e.target.value)}
              placeholder="e.g., 100MHz Dual-Channel, BS EE Laboratory"
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="equip-stock">
                Total Baseline Stock <span className="req">*</span>
              </label>
              <input
                type="number"
                id="equip-stock"
                min={0}
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                required
              />
            </div>

            {isEdit && (
              <div className="form-group">
                <label htmlFor="equip-damaged">Damaged Units</label>
                <input
                  type="number"
                  id="equip-damaged"
                  min={0}
                  value={damaged}
                  onChange={(e) => setDamaged(e.target.value)}
                />
              </div>
            )}
          </div>

          {error && <div className="inline-alert inline-alert--error">{error}</div>}

          <div className="modal-actions">
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? "Saving..." : "Save Equipment"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
