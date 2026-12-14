
<script setup lang="ts">
import { reactive, watch } from "vue";
import DynamicField from "./DynamicField.vue";

import type {
  DynamicFormSchema,
  DynamicFormValues,
} from "../../types/form-schema";

const props = defineProps<{
  schema: DynamicFormSchema;
  initialValues?: DynamicFormValues;
  editing?: boolean;
  saving?: boolean;
  error?: string;
}>();

const emit = defineEmits<{
  submit: [values: DynamicFormValues];
  cancel: [];
}>();

const formData = reactive<DynamicFormValues>({});

function initializeForm() {
  Object.keys(formData).forEach((key) => {
    delete formData[key];
  });

  props.schema.fields.forEach((field) => {
    const initialValue = props.initialValues?.[field.name];

    formData[field.name] =
      initialValue !== undefined
        ? initialValue
        : field.type === "BOOLEAN"
          ? false
          : "";
  });
}

watch(
  () => [props.schema, props.initialValues],
  initializeForm,
  { immediate: true },
);

function handleSubmit() {
  emit("submit", { ...formData });
}
</script>

<template>
  <div class="create-record-form">
    <div class="form-heading">
      <div>
        <h3>
          {{ editing ? "Edit Record" : "Create New Record" }}
        </h3>
        <p>
          Enter the information below to
          {{ editing ? "update" : "create" }} this record.
        </p>
      </div>
    </div>

    <p v-if="error" class="form-error">
      {{ error }}
    </p>

    <form @submit.prevent="handleSubmit">
      <div class="dynamic-form-grid">
        <DynamicField
          v-for="field in schema.fields"
          :key="field.id"
          :field="field"
          v-model="formData[field.name]"
        />
      </div>

      <div class="form-footer">
        <button
          type="button"
          class="cancel-button"
          :disabled="saving"
          @click="emit('cancel')"
        >
          Cancel
        </button>

        <button
          type="submit"
          class="save-button"
          :disabled="saving"
        >
          {{ saving ? "Saving..." : editing ? "Update Record" : "Save Record" }}
        </button>
      </div>
    </form>
  </div>
</template>

<style scoped>
.create-record-form {
  margin: 22px 0;
  padding: 26px;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  background: #ffffff;
  box-shadow: 0 3px 12px rgba(15, 23, 42, 0.04);
}

.form-heading {
  margin-bottom: 24px;
}

.form-heading h3 {
  margin: 0 0 7px;
  color: #1e293b;
  font-size: 20px;
  font-weight: 700;
}

.form-heading p {
  margin: 0;
  color: #64748b;
  font-size: 13px;
}

.dynamic-form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 21px 24px;
}

.dynamic-form-grid :deep(.field-full-width) {
  grid-column: 1 / -1;
}

.dynamic-form-grid :deep(.field-checkbox) {
  justify-content: end;
}

.form-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 28px;
  padding-top: 20px;
  border-top: 1px solid #edf0f5;
}

.form-footer button {
  min-width: 115px;
  padding: 10px 18px;
  border-radius: 8px;
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s, border-color 0.2s;
}

.cancel-button {
  border: 1px solid #dce3ed;
  background: #ffffff;
  color: #475569;
}

.cancel-button:hover:not(:disabled) {
  background: #f8fafc;
  border-color: #94a3b8;
}

.save-button {
  border: 1px solid #2563eb;
  background: #2563eb;
  color: #ffffff;
}

.save-button:hover:not(:disabled) {
  background: #1d4ed8;
}

.form-footer button:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.form-error {
  margin-bottom: 20px;
  padding: 12px 15px;
  border: 1px solid #fecaca;
  border-radius: 8px;
  background: #fef2f2;
  color: #b91c1c;
  font-size: 13px;
}

@media (max-width: 650px) {
  .create-record-form {
    padding: 18px;
  }

  .dynamic-form-grid {
    grid-template-columns: 1fr;
    gap: 17px;
  }

  .dynamic-form-grid :deep(.field-full-width) {
    grid-column: auto;
  }

  .form-footer {
    flex-direction: column-reverse;
  }

  .form-footer button {
    width: 100%;
  }
}
</style>
