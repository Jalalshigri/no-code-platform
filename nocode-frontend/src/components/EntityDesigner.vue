<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { getApplications, type Application } from "../services/applicationApi";
const emit = defineEmits<{
  (event: "back-to-dashboard"): void;
}>();
import {
  getEntities,
  createEntity,
  getFields,
  createField,
  updateField,
  deleteField,
  type AppEntity,
  type EntityField,
  type CreateFieldRequest,
} from "../services/entityApi";
const props = defineProps<{
  initialApplicationId: number | null;
}>();
const applications = ref<Application[]>([]);
const selectedApplicationId = ref<number | null>(null);
const selectedApplication = computed(() =>
  applications.value.find(
    (application) => application.id === selectedApplicationId.value,
  ),
);
const entities = ref<AppEntity[]>([]);
const loading = ref(false);
const saving = ref(false);

const errorMessage = ref("");
const successMessage = ref("");

const newEntityName = ref("");
const selectedEntityId = ref<number | null>(null);
const fields = ref<EntityField[]>([]);

const editingFieldId = ref<number | null>(null);

const newFieldName = ref("");
const newFieldType = ref("STRING");
const newFieldRequired = ref(false);

const newFieldMinLength = ref<number | null>(null);
const newFieldMaxLength = ref<number | null>(null);
const newFieldMinValue = ref<number | null>(null);
const newFieldMaxValue = ref<number | null>(null);

onMounted(async () => {
  try {
    applications.value = await getApplications();
  } catch (error) {
    errorMessage.value =
      error instanceof Error ? error.message : "Unable to load applications.";
  }
});
watch(
  () => props.initialApplicationId,
  (applicationId) => {
    if (applicationId !== null) {
      selectedApplicationId.value = applicationId;
      loadEntities();
    }
  },
  { immediate: true },
);
async function loadEntities() {
  if (selectedApplicationId.value === null) {
    entities.value = [];
    fields.value = [];
    selectedEntityId.value = null;
    editingFieldId.value = null;
    return;
  }

  loading.value = true;
  errorMessage.value = "";
  successMessage.value = "";
  fields.value = [];
  selectedEntityId.value = null;
  editingFieldId.value = null;

  try {
    const result = await getEntities(selectedApplicationId.value);
    entities.value = Array.isArray(result) ? result : [];
  } catch (error) {
    errorMessage.value =
      error instanceof Error ? error.message : "Unable to load entities.";
  } finally {
    loading.value = false;
  }
}

async function loadFields(entityId: number) {
  if (selectedApplicationId.value === null) {
    fields.value = [];
    return;
  }

  selectedEntityId.value = entityId;
  fields.value = [];
  editingFieldId.value = null;
  errorMessage.value = "";
  successMessage.value = "";

  try {
    const result = await getFields(selectedApplicationId.value, entityId);
    fields.value = Array.isArray(result) ? result : [];
  } catch (error) {
    errorMessage.value =
      error instanceof Error ? error.message : "Unable to load fields.";
  }
}

function resetFieldForm() {
  editingFieldId.value = null;
  newFieldName.value = "";
  newFieldType.value = "STRING";
  newFieldRequired.value = false;
  newFieldMinLength.value = null;
  newFieldMaxLength.value = null;
  newFieldMinValue.value = null;
  newFieldMaxValue.value = null;
}

function startEditField(field: EntityField) {
  editingFieldId.value = field.id;
  newFieldName.value = field.name;
  newFieldType.value = field.type;
  newFieldRequired.value = field.required;

  newFieldMinLength.value = field.minLength ?? null;
  newFieldMaxLength.value = field.maxLength ?? null;
  newFieldMinValue.value = field.minValue ?? null;
  newFieldMaxValue.value = field.maxValue ?? null;

  errorMessage.value = "";
  successMessage.value = "";
}

function cancelEditField() {
  resetFieldForm();
  errorMessage.value = "";
  successMessage.value = "";
}

async function saveField() {
  const applicationId = selectedApplicationId.value;
  const entityId = selectedEntityId.value;

  if (applicationId === null) {
    errorMessage.value = "Please select an application first.";
    return;
  }

  if (entityId === null) {
    errorMessage.value = "Please select an entity first.";
    return;
  }

  const name = newFieldName.value.trim();

  if (name.length < 2 || name.length > 100) {
    errorMessage.value = "Field name must be between 2 and 100 characters.";
    return;
  }

  if (
    newFieldMinLength.value !== null &&
    newFieldMaxLength.value !== null &&
    newFieldMinLength.value > newFieldMaxLength.value
  ) {
    errorMessage.value = "Minimum length cannot exceed maximum length.";
    return;
  }

  if (
    newFieldMinValue.value !== null &&
    newFieldMaxValue.value !== null &&
    newFieldMinValue.value > newFieldMaxValue.value
  ) {
    errorMessage.value = "Minimum value cannot exceed maximum value.";
    return;
  }

  const request: CreateFieldRequest = {
    name,
    type: newFieldType.value as CreateFieldRequest["type"],
    required: newFieldRequired.value,
    minLength:
      newFieldType.value === "STRING" || newFieldType.value === "TEXT"
        ? newFieldMinLength.value
        : null,
    maxLength:
      newFieldType.value === "STRING" || newFieldType.value === "TEXT"
        ? newFieldMaxLength.value
        : null,
    minValue:
      newFieldType.value === "INTEGER" || newFieldType.value === "DECIMAL"
        ? newFieldMinValue.value
        : null,
    maxValue:
      newFieldType.value === "INTEGER" || newFieldType.value === "DECIMAL"
        ? newFieldMaxValue.value
        : null,
  };

  saving.value = true;
  errorMessage.value = "";
  successMessage.value = "";

  try {
    if (editingFieldId.value !== null) {
      await updateField(applicationId, entityId, editingFieldId.value, request);

      resetFieldForm();
      await loadFields(entityId);

      successMessage.value = "Field updated successfully.";
    } else {
      await createField(applicationId, entityId, request);

      resetFieldForm();
      await loadFields(entityId);

      successMessage.value = "Field created successfully.";
    }

    // Refresh entity information so field counts and lists stay current.
    const result = await getEntities(applicationId);
    entities.value = Array.isArray(result) ? result : [];
  } catch (error) {
    errorMessage.value =
      error instanceof Error ? error.message : "Unable to save field.";
  } finally {
    saving.value = false;
  }
}

async function removeField(fieldId: number) {
  const applicationId = selectedApplicationId.value;
  const entityId = selectedEntityId.value;

  if (applicationId === null || entityId === null) {
    return;
  }

  const confirmed = window.confirm(
    "Are you sure you want to delete this field?",
  );

  if (!confirmed) {
    return;
  }

  saving.value = true;
  errorMessage.value = "";
  successMessage.value = "";

  try {
    await deleteField(applicationId, entityId, fieldId);

    if (editingFieldId.value === fieldId) {
      resetFieldForm();
    }

    await loadFields(entityId);

    const result = await getEntities(applicationId);
    entities.value = Array.isArray(result) ? result : [];

    successMessage.value = "Field deleted successfully.";
  } catch (error) {
    errorMessage.value =
      error instanceof Error ? error.message : "Failed to delete field.";
  } finally {
    saving.value = false;
  }
}

async function addEntity() {
  const applicationId = selectedApplicationId.value;
  const name = newEntityName.value.trim();

  if (applicationId === null) {
    errorMessage.value = "Please select an application first.";
    return;
  }

  if (name.length < 2 || name.length > 100) {
    errorMessage.value = "Entity name must be between 2 and 100 characters.";
    return;
  }

  saving.value = true;
  errorMessage.value = "";
  successMessage.value = "";

  try {
    await createEntity(applicationId, { name });

    newEntityName.value = "";

    await loadEntities();

    successMessage.value = "Entity created successfully.";
  } catch (error) {
    errorMessage.value =
      error instanceof Error ? error.message : "Unable to create entity.";
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <section class="entity-designer">
    <div class="designer-header">
      <div>
        <p class="eyebrow">DATA MODELING</p>
        <h1>Entity Designer</h1>

        <p class="description">
          Define the data structure for your application.
        </p>

        <p v-if="selectedApplication" class="selected-application">
          Selected Application:
          <strong>{{ selectedApplication.name }}</strong>
          (ID: {{ selectedApplication.id }})
        </p>
      </div>

      <button
        type="button"
        class="secondary-button"
        @click="emit('back-to-dashboard')"
      >
        ← Back to Dashboard
      </button>
    </div>

    <div class="designer-panel">
      <label for="application-select">Select application</label>

      <select
        id="application-select"
        v-model="selectedApplicationId"
        @change="loadEntities"
      >
        <option :value="null" disabled>Select an application</option>

        <option
          v-for="application in applications"
          :key="application.id"
          :value="application.id"
        >
          {{ application.name }} (ID: {{ application.id }})
        </option>
      </select>

      <div class="entity-create-form">
        <label for="entity-name">Entity name</label>

        <form @submit.prevent="addEntity">
          <input
            id="entity-name"
            v-model="newEntityName"
            type="text"
            placeholder="e.g. Customer, Product, Order"
            minlength="2"
            maxlength="100"
            required
          />

          <button
            type="submit"
            class="primary-button"
            :disabled="saving || selectedApplicationId === null"
          >
            {{ saving ? "Saving..." : "+ Create entity" }}
          </button>
        </form>
      </div>

      <p v-if="errorMessage" class="error-message">
        {{ errorMessage }}
      </p>

      <p v-if="successMessage" class="success-message">
        {{ successMessage }}
      </p>
    </div>

    <div class="entities-section">
      <div class="section-heading">
        <div>
          <h2>Entities</h2>
          <p>Entities define the data your application stores.</p>
        </div>

        <span class="count-label">{{ entities.length }} total</span>
      </div>

      <p v-if="loading">Loading entities...</p>

      <div v-else-if="entities.length > 0" class="entity-grid">
        <article
          v-for="entity in entities"
          :key="entity.id"
          class="entity-card"
        >
          <div class="entity-card-icon">▤</div>

          <h3>{{ entity.name }}</h3>
          <p>Entity ID: {{ entity.id }}</p>

          <div class="entity-card-footer">
            <span>{{ entity.fields?.length ?? 0 }} fields</span>
          </div>

          <div
            v-if="entity.fields && entity.fields.length > 0"
            class="entity-fields-list"
          >
            <div
              v-for="field in entity.fields"
              :key="field.id"
              class="entity-field-item"
            >
              <div>
                <strong>{{ field.name }}</strong>
                <span class="field-type">{{ field.type }}</span>
              </div>

              <span v-if="field.required" class="required-badge">
                Required
              </span>
            </div>
          </div>

          <p v-else class="no-fields-message">No fields added yet.</p>

          <button
            type="button"
            class="primary-button"
            @click="loadFields(entity.id)"
          >
            Manage Fields
          </button>
        </article>
      </div>

      <div v-else-if="selectedApplicationId !== null" class="empty-state">
        <h3>No entities yet</h3>
        <p>Create your first entity using the form above.</p>
      </div>

      <div v-else class="empty-state">
        <h3>Select an application</h3>
        <p>Choose an application to view its entities.</p>
      </div>
    </div>

    <!-- Field Management -->
    <div v-if="selectedEntityId !== null" class="designer-panel field-panel">
      <h2>Manage Fields</h2>
      <p>Add a field or edit an existing field for the selected entity.</p>

      <div v-if="fields.length > 0" class="managed-fields-list">
        <h3>Existing Fields</h3>

        <div v-for="field in fields" :key="field.id" class="entity-field-item">
          <div>
            <strong>{{ field.name }}</strong>
            <span class="field-type">{{ field.type }}</span>
          </div>

          <div class="field-actions">
            <span v-if="field.required" class="required-badge"> Required </span>

            <button
              type="button"
              class="secondary-button"
              :disabled="saving"
              @click="startEditField(field)"
            >
              Edit
            </button>

            <button
              type="button"
              class="delete-field-button"
              :disabled="saving"
              @click="removeField(field.id)"
            >
              Delete
            </button>
          </div>
        </div>
      </div>

      <p v-else class="no-fields-message">No fields added yet.</p>

      <form @submit.prevent="saveField">
        <h3>{{ editingFieldId !== null ? "Edit Field" : "Add Field" }}</h3>

        <div class="form-group">
          <label for="field-name">Field Name</label>

          <input
            id="field-name"
            v-model="newFieldName"
            type="text"
            placeholder="e.g. orderNumber"
            minlength="2"
            maxlength="100"
            required
          />
        </div>

        <div class="form-group">
          <label for="field-type">Field Type</label>

          <select id="field-type" v-model="newFieldType">
            <option value="STRING">String</option>
            <option value="TEXT">Text</option>
            <option value="INTEGER">Integer</option>
            <option value="DECIMAL">Decimal</option>
            <option value="BOOLEAN">Boolean</option>
            <option value="DATE">Date</option>
            <option value="DATETIME">Date and Time</option>
          </select>
        </div>

        <div class="form-group">
          <label>
            <input v-model="newFieldRequired" type="checkbox" />
            Required field
          </label>
        </div>

        <div v-if="newFieldType === 'STRING' || newFieldType === 'TEXT'">
          <div class="form-group">
            <label for="field-min-length">Minimum Length</label>

            <input
              id="field-min-length"
              v-model.number="newFieldMinLength"
              type="number"
              min="0"
              placeholder="Optional"
            />
          </div>

          <div class="form-group">
            <label for="field-max-length">Maximum Length</label>

            <input
              id="field-max-length"
              v-model.number="newFieldMaxLength"
              type="number"
              min="0"
              placeholder="Optional"
            />
          </div>
        </div>

        <div v-if="newFieldType === 'INTEGER' || newFieldType === 'DECIMAL'">
          <div class="form-group">
            <label for="field-min-value">Minimum Value</label>

            <input
              id="field-min-value"
              v-model.number="newFieldMinValue"
              type="number"
              placeholder="Optional"
            />
          </div>

          <div class="form-group">
            <label for="field-max-value">Maximum Value</label>

            <input
              id="field-max-value"
              v-model.number="newFieldMaxValue"
              type="number"
              placeholder="Optional"
            />
          </div>
        </div>

        <div class="field-actions">
          <button type="submit" class="primary-button" :disabled="saving">
            {{
              saving
                ? "Saving..."
                : editingFieldId !== null
                  ? "Save Changes"
                  : "Add Field"
            }}
          </button>

          <button
            v-if="editingFieldId !== null"
            type="button"
            class="secondary-button"
            :disabled="saving"
            @click="cancelEditField"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  </section>
</template>
