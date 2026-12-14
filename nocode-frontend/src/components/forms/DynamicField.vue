
<script setup lang="ts">
import type { EntityField } from "../../services/entityApi";

defineProps<{
  field: EntityField;
  modelValue: unknown;
}>();

const emit = defineEmits<{
  "update:modelValue": [value: unknown];
}>();

function updateValue(event: Event) {
  const target = event.target as HTMLInputElement | HTMLTextAreaElement;

  if (target instanceof HTMLInputElement && target.type === "checkbox") {
    emit("update:modelValue", target.checked);
    return;
  }

  emit("update:modelValue", target.value);
}
</script>

<template>
  <div
    class="dynamic-field"
    :class="{
      'field-checkbox': field.type === 'BOOLEAN',
      'field-full-width': field.type === 'TEXT'
    }"
  >
    <label :for="`record-field-${field.id}`">
      {{ field.name }}
      <span v-if="field.required" class="required-indicator">*</span>
    </label>

    <input
      v-if="field.type === 'STRING'"
      :id="`record-field-${field.id}`"
      type="text"
      :value="modelValue as string"
      :required="field.required"
      :minlength="field.minLength ?? undefined"
      :maxlength="field.maxLength ?? undefined"
      :placeholder="`Enter ${field.name}`"
      @input="updateValue"
    />

    <textarea
      v-else-if="field.type === 'TEXT'"
      :id="`record-field-${field.id}`"
      :value="modelValue as string"
      :required="field.required"
      :minlength="field.minLength ?? undefined"
      :maxlength="field.maxLength ?? undefined"
      :placeholder="`Enter ${field.name}`"
      rows="4"
      @input="updateValue"
    />

    <input
      v-else-if="field.type === 'INTEGER' || field.type === 'DECIMAL'"
      :id="`record-field-${field.id}`"
      type="number"
      :step="field.type === 'INTEGER' ? 1 : 'any'"
      :value="modelValue as string | number"
      :required="field.required"
      :min="field.minValue ?? undefined"
      :max="field.maxValue ?? undefined"
      :placeholder="`Enter ${field.name}`"
      @input="updateValue"
    />

    <label
      v-else-if="field.type === 'BOOLEAN'"
      :for="`record-field-${field.id}`"
      class="checkbox-control"
    >
      <input
        :id="`record-field-${field.id}`"
        type="checkbox"
        :checked="Boolean(modelValue)"
        @change="updateValue"
      />
      <span>{{ Boolean(modelValue) ? "Yes" : "No" }}</span>
    </label>

    <input
      v-else-if="field.type === 'DATE'"
      :id="`record-field-${field.id}`"
      type="date"
      :value="modelValue as string"
      :required="field.required"
      @input="updateValue"
    />

    <input
      v-else-if="field.type === 'DATETIME'"
      :id="`record-field-${field.id}`"
      type="datetime-local"
      :value="modelValue as string"
      :required="field.required"
      @input="updateValue"
    />

    <p v-else class="unsupported-field">
      Unsupported field type: {{ field.type }}
    </p>
  </div>
</template>

<style scoped>
.dynamic-field {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.dynamic-field > label:first-child {
  color: #334155;
  font-size: 13px;
  font-weight: 600;
}

.required-indicator {
  color: #dc2626;
  margin-left: 3px;
}

.dynamic-field input:not([type="checkbox"]),
.dynamic-field textarea {
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
  padding: 11px 13px;
  border: 1px solid #dce3ed;
  border-radius: 8px;
  background: #ffffff;
  color: #1e293b;
  font-family: inherit;
  font-size: 14px;
  outline: none;
  transition: border-color 0.2s, box-shadow 0.2s;
}

.dynamic-field input:not([type="checkbox"]) {
  min-height: 42px;
}

.dynamic-field textarea {
  resize: vertical;
  min-height: 95px;
}

.dynamic-field input:focus,
.dynamic-field textarea:focus {
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

.dynamic-field input::placeholder,
.dynamic-field textarea::placeholder {
  color: #94a3b8;
}

.checkbox-control {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 42px;
  padding: 0 12px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  background: #f8fafc;
  cursor: pointer;
}

.checkbox-control input {
  width: 17px;
  height: 17px;
  accent-color: #2563eb;
  cursor: pointer;
}

.checkbox-control span {
  color: #475569;
  font-size: 13px;
}

.unsupported-field {
  color: #dc2626;
  font-size: 13px;
}
</style>
