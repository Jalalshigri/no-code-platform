<script setup lang="ts">
import { ref, watch, computed } from "vue";
import { getApplications, type Application } from "../services/applicationApi";
import { getEntities, type AppEntity } from "../services/entityApi";
import {
  getRecords,
  createRecord,
  updateRecord,
  deleteRecord,
  type AppRecord,
} from "../services/recordApi";

const applications = ref<Application[]>([]);
const entities = ref<AppEntity[]>([]);
const records = ref<AppRecord[]>([]);
const searchQuery = ref("");
const formData = ref<Record<string, string | number | boolean>>({});
const showCreateForm = ref(false);
const savingRecord = ref(false);
const formError = ref("");
const editingRecordId = ref<number | null>(null);
const selectedApplicationId = ref<number | "">("");
const selectedEntityId = ref<number | "">("");

const selectedEntity = computed(() =>
  entities.value.find((entity) => entity.id === selectedEntityId.value),
);

const loadingApplications = ref(false);
const loadingEntities = ref(false);
const loadingRecords = ref(false);
const errorMessage = ref("");

async function loadApplications() {
  loadingApplications.value = true;
  errorMessage.value = "";

  try {
    applications.value = await getApplications();
  } catch (error) {
    errorMessage.value =
      error instanceof Error ? error.message : "Failed to load applications.";
  } finally {
    loadingApplications.value = false;
  }
}

async function loadEntities(applicationId: number) {
  loadingEntities.value = true;
  entities.value = [];
  records.value = [];
  selectedEntityId.value = "";
  errorMessage.value = "";

  try {
    entities.value = await getEntities(applicationId);
  } catch (error) {
    errorMessage.value =
      error instanceof Error ? error.message : "Failed to load entities.";
  } finally {
    loadingEntities.value = false;
  }
}

async function loadRecords(applicationId: number, entityId: number) {
  loadingRecords.value = true;
  records.value = [];
  errorMessage.value = "";

  try {
    records.value = await getRecords(applicationId, entityId);
  } catch (error) {
    errorMessage.value =
      error instanceof Error ? error.message : "Failed to load records.";
  } finally {
    loadingRecords.value = false;
  }
}
function openCreateForm() {
  if (!selectedEntity.value) {
    return;
  }
  editingRecordId.value = null;
  formData.value = {};

  for (const field of selectedEntity.value.fields) {
    if (field.type === "BOOLEAN") {
      formData.value[field.name] = false;
    } else {
      formData.value[field.name] = "";
    }
  }

  formError.value = "";
  showCreateForm.value = true;
}
function openEditForm(record: AppRecord) {
  editingRecordId.value = record.id;

  formData.value = {};

  for (const field of selectedEntity.value?.fields ?? []) {
    const value = record.data[field.name];

    formData.value[field.name] =
      value === null || value === undefined
        ? field.type === "BOOLEAN"
          ? false
          : ""
        : typeof value === "boolean" || typeof value === "number"
          ? value
          : String(value);
  }

  formError.value = "";
  showCreateForm.value = true;
}
function closeCreateForm() {
  showCreateForm.value = false;
  formData.value = {};
  formError.value = "";
  editingRecordId.value = null;
}
function validateRecord(): string | null {
  const fields = selectedEntity.value?.fields ?? [];

  for (const field of fields) {
    const value = formData.value[field.name];

    // Check required fields
    if (field.required) {
      if (
        value === undefined ||
        value === null ||
        (typeof value === "string" && value.trim() === "")
      ) {
        return `${field.name} is required.`;
      }
    }

    // Skip optional empty fields
    if (value === undefined || value === null || value === "") {
      continue;
    }

    // Validate string length
    if (field.type === "STRING" || field.type === "TEXT") {
      if (
        field.minLength !== null &&
        field.minLength !== undefined &&
        String(value).length < field.minLength
      ) {
        return `${field.name} must contain at least ${field.minLength} characters.`;
      }

      if (
        field.maxLength !== null &&
        field.maxLength !== undefined &&
        String(value).length > field.maxLength
      ) {
        return `${field.name} cannot exceed ${field.maxLength} characters.`;
      }
    }

    // Validate numeric values
    if (field.type === "INTEGER" || field.type === "DECIMAL") {
      const numericValue = Number(value);

      if (!Number.isFinite(numericValue)) {
        return `${field.name} must be a valid number.`;
      }

      if (field.type === "INTEGER" && !Number.isInteger(numericValue)) {
        return `${field.name} must be a whole number.`;
      }

      if (
        field.minValue !== null &&
        field.minValue !== undefined &&
        numericValue < field.minValue
      ) {
        return `${field.name} must be at least ${field.minValue}.`;
      }

      if (
        field.maxValue !== null &&
        field.maxValue !== undefined &&
        numericValue > field.maxValue
      ) {
        return `${field.name} cannot exceed ${field.maxValue}.`;
      }
    }
  }

  return null;
}
// function validateCSVRow(row: Record<string, string>): string | null {
//   const fields = selectedEntity.value?.fields ?? [];

//   for (const field of fields) {
//     const value = row[field.name];

//     // Check required fields
//     if (field.required) {
//       if (value === undefined || value === null || value.trim() === "") {
//         return `${field.name} is required.`;
//       }
//     }

//     // Skip optional empty fields
//     if (value === undefined || value === null || value === "") {
//       continue;
//     }

//     // Validate string length
//     if (field.type === "STRING" || field.type === "TEXT") {
//       if (
//         field.minLength !== null &&
//         field.minLength !== undefined &&
//         value.length < field.minLength
//       ) {
//         return `${field.name} must contain at least ${field.minLength} characters.`;
//       }

//       if (
//         field.maxLength !== null &&
//         field.maxLength !== undefined &&
//         value.length > field.maxLength
//       ) {
//         return `${field.name} cannot exceed ${field.maxLength} characters.`;
//       }
//     }

//     // Validate numeric values
//     if (field.type === "INTEGER" || field.type === "DECIMAL") {
//       const numericValue = Number(value);

//       if (!Number.isFinite(numericValue)) {
//         return `${field.name} must be a valid number.`;
//       }

//       if (field.type === "INTEGER" && !Number.isInteger(numericValue)) {
//         return `${field.name} must be a whole number.`;
//       }

//       if (
//         field.minValue !== null &&
//         field.minValue !== undefined &&
//         numericValue < field.minValue
//       ) {
//         return `${field.name} must be at least ${field.minValue}.`;
//       }

//       if (
//         field.maxValue !== null &&
//         field.maxValue !== undefined &&
//         numericValue > field.maxValue
//       ) {
//         return `${field.name} cannot exceed ${field.maxValue}.`;
//       }
//     }
//   }

//   return null;
// }
function validateCSVRow(row: Record<string, string>): string | null {
  const fields = selectedEntity.value?.fields ?? [];

  for (const field of fields) {
    const value = row[field.name];

    // Check required fields
    if (field.required) {
      if (value === undefined || value === null || value.trim() === "") {
        return `${field.name} is required.`;
      }
    }

    // Skip optional empty fields
    if (value === undefined || value === null || value.trim() === "") {
      continue;
    }

    // Validate string length
    if (field.type === "STRING" || field.type === "TEXT") {
      if (
        field.minLength !== null &&
        field.minLength !== undefined &&
        value.length < field.minLength
      ) {
        return `${field.name} must contain at least ${field.minLength} characters.`;
      }

      if (
        field.maxLength !== null &&
        field.maxLength !== undefined &&
        value.length > field.maxLength
      ) {
        return `${field.name} cannot exceed ${field.maxLength} characters.`;
      }
    }

    // Validate numeric values
    if (field.type === "INTEGER" || field.type === "DECIMAL") {
      const numericValue = Number(value);

      if (!Number.isFinite(numericValue)) {
        return `${field.name} must be a valid number.`;
      }

      if (field.type === "INTEGER" && !Number.isInteger(numericValue)) {
        return `${field.name} must be a whole number.`;
      }

      if (
        field.minValue !== null &&
        field.minValue !== undefined &&
        numericValue < field.minValue
      ) {
        return `${field.name} must be at least ${field.minValue}.`;
      }

      if (
        field.maxValue !== null &&
        field.maxValue !== undefined &&
        numericValue > field.maxValue
      ) {
        return `${field.name} cannot exceed ${field.maxValue}.`;
      }
    }

    // Validate BOOLEAN values
    if (field.type === "BOOLEAN") {
      const booleanValue = value.trim().toLowerCase();

      if (booleanValue !== "true" && booleanValue !== "false") {
        return `${field.name} must be true or false.`;
      }
    }

    // Validate DATE values (YYYY-MM-DD)
    if (field.type === "DATE") {
      const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());

      if (!dateMatch) {
        return `${field.name} must use YYYY-MM-DD format.`;
      }

      const year = Number(dateMatch[1]);
      const month = Number(dateMatch[2]);
      const day = Number(dateMatch[3]);

      const date = new Date(Date.UTC(year, month - 1, day));

      if (
        date.getUTCFullYear() !== year ||
        date.getUTCMonth() !== month - 1 ||
        date.getUTCDate() !== day
      ) {
        return `${field.name} must be a valid calendar date.`;
      }
    }

    // Validate DATETIME values (YYYY-MM-DDTHH:mm:ss)
    if (field.type === "DATETIME") {
      const dateTimeMatch =
        /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,9}))?$/.exec(
          value.trim(),
        );

      if (!dateTimeMatch) {
        return `${field.name} must use YYYY-MM-DDTHH:mm:ss format.`;
      }

      const year = Number(dateTimeMatch[1]);
      const month = Number(dateTimeMatch[2]);
      const day = Number(dateTimeMatch[3]);
      const hour = Number(dateTimeMatch[4]);
      const minute = Number(dateTimeMatch[5]);
      const second = Number(dateTimeMatch[6]);

      const date = new Date(Date.UTC(year, month - 1, day));

      if (
        date.getUTCFullYear() !== year ||
        date.getUTCMonth() !== month - 1 ||
        date.getUTCDate() !== day ||
        hour > 23 ||
        minute > 59 ||
        second > 59
      ) {
        return `${field.name} must be a valid date and time.`;
      }
    }
  }

  return null;
}
async function importRecords() {
  if (importingRecords.value) {
    return;
  }

  importingRecords.value = true;
  const applicationId = selectedApplicationId.value;
  const entityId = selectedEntityId.value;

  if (!applicationId || !entityId) {
    importError.value = "Please select an application and entity.";
    return;
  }

  if (importPreview.value.length === 0) {
    importError.value = "No records available to import.";
    return;
  }

  if (importValidationErrors.value.some(Boolean)) {
    importError.value = "Please fix all validation errors before importing.";
    return;
  }

  importError.value = "";

  let importedCount = 0;

  try {
    for (const row of importPreview.value) {
      const recordData: Record<string, unknown> = {};

      for (const field of selectedEntity.value?.fields ?? []) {
        const value = row[field.name] ?? "";

        // Skip optional empty fields
        if (value === "" && !field.required) {
          continue;
        }

        // Convert numeric values
        if (field.type === "INTEGER" || field.type === "DECIMAL") {
          recordData[field.name] = Number(value);
        } else if (field.type === "BOOLEAN") {
          recordData[field.name] = value.toLowerCase() === "true";
        } else {
          recordData[field.name] = value;
        }
      }

      await createRecord(applicationId, entityId, {
        data: recordData,
      });

      importedCount++;
    }

    await loadRecords(applicationId, entityId);

    importPreview.value = [];
    importValidationErrors.value = [];
    selectedCSVFile.value = null;

    importError.value = `Successfully imported ${importedCount} records.`;
  } catch (error) {
    importError.value = `Import stopped after ${importedCount} records. ${
      error instanceof Error ? error.message : "Unknown error."
    }`;
  } finally {
    importingRecords.value = false;
  }
}
async function saveRecord() {
  if (!selectedApplicationId.value || !selectedEntityId.value) {
    return;
  }
  const validationError = validateRecord();

  if (validationError) {
    formError.value = validationError;
    return;
  }
  savingRecord.value = true;
  formError.value = "";

  try {
    const recordData = { ...formData.value };

    // Convert numeric fields to JavaScript numbers
    for (const field of selectedEntity.value?.fields ?? []) {
      const value = recordData[field.name];

      if (field.type === "INTEGER" || field.type === "DECIMAL") {
        if (value !== "" && value !== undefined && value !== null) {
          recordData[field.name] = Number(value);
        } else {
          delete recordData[field.name];
        }
      }
    }

    if (editingRecordId.value !== null) {
      await updateRecord(
        selectedApplicationId.value,
        selectedEntityId.value,
        editingRecordId.value,
        {
          data: recordData,
        },
      );
    } else {
      await createRecord(selectedApplicationId.value, selectedEntityId.value, {
        data: recordData,
      });
    }

    await loadRecords(selectedApplicationId.value, selectedEntityId.value);

    closeCreateForm();
  } catch (error) {
    formError.value =
      error instanceof Error ? error.message : "Failed to create record.";
  } finally {
    savingRecord.value = false;
  }
}
async function handleDeleteRecord(record: AppRecord) {
  if (!selectedApplicationId.value || !selectedEntityId.value) {
    return;
  }

  const confirmed = window.confirm(
    `Are you sure you want to delete Record #${record.id}?`,
  );

  if (!confirmed) {
    return;
  }

  try {
    await deleteRecord(
      selectedApplicationId.value,
      selectedEntityId.value,
      record.id,
    );

    await loadRecords(selectedApplicationId.value, selectedEntityId.value);
  } catch (error) {
    errorMessage.value =
      error instanceof Error ? error.message : "Failed to delete record.";
  }
}
watch(selectedApplicationId, (applicationId) => {
  if (applicationId !== "") {
    void loadEntities(applicationId);
  } else {
    entities.value = [];
    records.value = [];
    selectedEntityId.value = "";
  }
});
const filteredRecords = computed(() => {
  const query = searchQuery.value.trim().toLowerCase();

  if (!query) {
    return records.value;
  }

  return records.value.filter((record) => {
    const recordId = String(record.id);

    const fieldValues = Object.values(record.data)
      .map((value) => String(value ?? ""))
      .join(" ");

    return (
      recordId.includes(query) || fieldValues.toLowerCase().includes(query)
    );
  });
});
// Pagination state
const currentPage = ref(1);
const pageSize = ref(10);

// Calculate total pages
const totalPages = computed(() =>
  Math.max(1, Math.ceil(filteredRecords.value.length / pageSize.value)),
);

// Get records for the current page
const paginatedRecords = computed(() => {
  const startIndex = (currentPage.value - 1) * pageSize.value;

  return sortedRecords.value.slice(startIndex, startIndex + pageSize.value);
});
const sortedRecords = computed(() => {
  return [...filteredRecords.value].sort((a, b) => a.id - b.id);
});
// CSV import state
const selectedCSVFile = ref<File | null>(null);
const importError = ref("");
const importPreview = ref<Record<string, string>[]>([]);
const importValidationErrors = ref<string[]>([]);
const importingRecords = ref(false);
// Reset to page 1 when the search changes
watch(searchQuery, () => {
  currentPage.value = 1;
});

// Keep the current page valid when records are removed or filtered
watch(totalPages, (pages) => {
  if (currentPage.value > pages) {
    currentPage.value = pages;
  }
});
watch(selectedEntityId, (entityId) => {
  if (selectedApplicationId.value !== "" && entityId !== "") {
    void loadRecords(selectedApplicationId.value, entityId);
  } else {
    records.value = [];
  }
});
function getStringValue(fieldName: string): string {
  const value = formData.value[fieldName];
  return typeof value === "string" ? value : "";
}

function setStringValue(fieldName: string, value: string) {
  formData.value[fieldName] = value;
}
function exportRecordsToCSV() {
  if (!selectedEntity.value || records.value.length === 0) {
    return;
  }

  const fields = selectedEntity.value.fields;

  // Create CSV column headers
  const headers = ["Record ID", ...fields.map((field) => field.name)];

  // Escape CSV values safely
  const escapeCSV = (value: unknown): string => {
    const text = String(value ?? "");

    return `"${text.replace(/"/g, '""')}"`;
  };

  // Convert records into CSV rows
  const rows = records.value.map((record) => {
    return [record.id, ...fields.map((field) => record.data[field.name] ?? "")]
      .map(escapeCSV)
      .join(",");
  });

  const csvContent = [headers.map(escapeCSV).join(","), ...rows].join("\r\n");

  // Add UTF-8 BOM for better Excel compatibility
  const blob = new Blob(["\uFEFF" + csvContent], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `${selectedEntity.value.name}_records.csv`;

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);
}
function handleCSVFile(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];

  importError.value = "";
  importPreview.value = [];
  selectedCSVFile.value = null;

  if (!file) {
    return;
  }

  if (!file.name.toLowerCase().endsWith(".csv")) {
    importError.value = "Please select a CSV file.";
    input.value = "";
    return;
  }

  selectedCSVFile.value = file;

  const reader = new FileReader();

  reader.onload = () => {
    const content = String(reader.result ?? "");

    if (!content.trim()) {
      importError.value = "The selected CSV file is empty.";
      selectedCSVFile.value = null;
      return;
    }

    let rows: string[][];

    try {
      rows = parseCSV(content.replace(/^\uFEFF/, ""));
    } catch (error) {
      importError.value =
        error instanceof Error ? error.message : "Invalid CSV file.";

      selectedCSVFile.value = null;
      return;
    }

    rows = rows.filter((row) => row.some((value) => value.trim() !== ""));

    if (rows.length < 2) {
      importError.value =
        "The CSV file must contain headers and at least one record.";

      selectedCSVFile.value = null;
      return;
    }

    if (rows.length < 2) {
      importError.value =
        "The CSV file must contain headers and at least one record.";
      selectedCSVFile.value = null;
      return;
    }

    const headers = rows[0].map((header) => header.trim());

    const expectedHeaders = [
      "Record ID",
      ...(selectedEntity.value?.fields.map((field) => field.name) ?? []),
    ];

    const normalizedHeaders = headers.map((header) => header.toLowerCase());

    const missingHeaders = expectedHeaders.filter(
      (header) => !normalizedHeaders.includes(header.toLowerCase()),
    );

    if (missingHeaders.length > 0) {
      importError.value = `Missing CSV columns: ${missingHeaders.join(", ")}`;
      selectedCSVFile.value = null;
      return;
    }

    importPreview.value = rows.slice(1).map((values) => {
      return Object.fromEntries(
        headers.map((header, index) => [header, values[index] ?? ""]),
      );
    });

    importValidationErrors.value = importPreview.value.map((row, index) => {
      const error = validateCSVRow(row);

      return error ? `Row ${index + 2}: ${error}` : "";
    });
  };

  reader.onerror = () => {
    importError.value = "Unable to read the selected CSV file.";
    selectedCSVFile.value = null;
  };

  reader.readAsText(file);
}
function parseCSV(content: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let value = "";
  let insideQuotes = false;

  for (let i = 0; i < content.length; i++) {
    const char = content[i];
    const nextChar = content[i + 1];

    if (char === '"' && insideQuotes && nextChar === '"') {
      value += '"';
      i++;
    } else if (char === '"') {
      insideQuotes = !insideQuotes;
    } else if (char === "," && !insideQuotes) {
      row.push(value);
      value = "";
    } else if ((char === "\n" || char === "\r") && !insideQuotes) {
      if (char === "\r" && nextChar === "\n") {
        i++;
      }

      row.push(value);
      rows.push(row);

      row = [];
      value = "";
    } else {
      value += char;
    }
  }

  if (insideQuotes) {
    throw new Error("CSV contains an unclosed quotation mark.");
  }

  if (value.length > 0 || row.length > 0) {
    row.push(value);
    rows.push(row);
  }

  return rows;
}

void loadApplications();
</script>

<template>
  <div class="record-manager">
    <header class="page-header">
      <div>
        <h1>Records</h1>
        <p>Manage the data stored in your application entities.</p>
      </div>
    </header>

    <div class="selection-panel">
      <div class="form-group">
        <label for="record-application">Application</label>
        <select
          id="record-application"
          v-model="selectedApplicationId"
          :disabled="loadingApplications"
        >
          <option value="">Select an application</option>
          <option
            v-for="application in applications"
            :key="application.id"
            :value="application.id"
          >
            {{ application.name }}
          </option>
        </select>
      </div>

      <div class="form-group">
        <label for="record-entity">Entity</label>
        <select
          id="record-entity"
          v-model="selectedEntityId"
          :disabled="selectedApplicationId === '' || loadingEntities"
        >
          <option value="">Select an entity</option>
          <option
            v-for="entity in entities"
            :key="entity.id"
            :value="entity.id"
          >
            {{ entity.name }}
          </option>
        </select>
      </div>
    </div>

    <p v-if="errorMessage" class="error-message">
      {{ errorMessage }}
    </p>

    <div v-if="loadingApplications || loadingEntities" class="status-message">
      Loading...
    </div>

    <div v-else-if="selectedApplicationId === ''" class="empty-state">
      <h3>Select an application</h3>
      <p>Choose an application to see its entities and records.</p>
    </div>

    <div
      v-else-if="!loadingEntities && entities.length === 0"
      class="empty-state"
    >
      <h3>No entities found</h3>
      <p>Create an entity in Data Models before managing its records.</p>
    </div>

    <div v-else-if="selectedEntityId === ''" class="empty-state">
      <h3>Select an entity</h3>
      <p>Choose an entity to load its records.</p>
    </div>

    <div v-else class="records-panel">
      <div class="records-header">
        <h2>{{ selectedEntity?.name }} Records</h2>
        <button
          v-if="selectedEntity && records.length > 0"
          type="button"
          @click="exportRecordsToCSV"
        >
          Export CSV
        </button>
        <button v-if="selectedEntity" type="button" @click="openCreateForm">
          Create Record
        </button>
        <span>{{ records.length }} records</span>
      </div>
      <div v-if="selectedEntity" class="csv-import-section">
        <h3>Import Records from CSV</h3>

        <input type="file" accept=".csv,text/csv" @change="handleCSVFile" />

        <p v-if="importError" class="error-message">
          {{ importError }}
        </p>

        <p v-if="selectedCSVFile">Selected file: {{ selectedCSVFile.name }}</p>

        <p v-if="importPreview.length > 0">
          {{ importPreview.length }} records ready for preview.
        </p>
        <div v-if="importPreview.length > 0" class="import-preview">
          <div
            v-if="importValidationErrors.some((error) => error !== '')"
            class="import-validation-errors"
          >
            <h4>Validation Errors</h4>

            <ul>
              <template
                v-for="(error, index) in importValidationErrors"
                :key="index"
              >
                <li v-if="error">
                  {{ error }}
                </li>
              </template>
            </ul>
          </div>

          <p v-else class="import-success-message">
            All CSV records passed validation.
          </p>
          <h4>CSV Preview</h4>

          <div class="import-preview-table">
            <table>
              <thead>
                <tr>
                  <th
                    v-for="field in selectedEntity?.fields ?? []"
                    :key="field.id"
                  >
                    {{ field.name }}
                  </th>
                </tr>
              </thead>

              <tbody>
                <tr
                  v-for="(row, index) in importPreview.slice(0, 5)"
                  :key="index"
                >
                  <td
                    v-for="field in selectedEntity?.fields ?? []"
                    :key="field.id"
                  >
                    {{ row[field.name] ?? "" }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <p>Showing up to 5 records from the CSV file.</p>
          <div class="import-actions">
            <button
              type="button"
              :disabled="
                importingRecords ||
                importPreview.length === 0 ||
                importValidationErrors.filter(Boolean).length > 0
              "
              @click="importRecords"
            >
              {{
                importingRecords
                  ? "Importing..."
                  : `Import ${importPreview.length} Records`
              }}
            </button>
          </div>
        </div>
      </div>
      <div class="records-search">
        <input
          v-model="searchQuery"
          type="search"
          placeholder="Search records..."
          aria-label="Search records"
        />
      </div>
      <div v-if="showCreateForm" class="create-record-form">
        <h3>
          {{ editingRecordId !== null ? "Edit Record" : "Create New Record" }}
        </h3>
        <p v-if="formError" class="error-message">
          {{ formError }}
        </p>
        <div
          v-for="field in selectedEntity?.fields ?? []"
          :key="field.id"
          class="form-group"
        >
          <label :for="`record-field-${field.id}`">
            {{ field.name }}
            <span v-if="field.required">*</span>
          </label>

          <input
            v-if="field.type === 'STRING'"
            :id="`record-field-${field.id}`"
            v-model="formData[field.name]"
            type="text"
            :required="field.required"
            :minlength="field.minLength ?? undefined"
            :maxlength="field.maxLength ?? undefined"
          />

          <textarea
            v-else-if="field.type === 'TEXT'"
            :id="`record-field-${field.id}`"
            :value="getStringValue(field.name)"
            @input="
              setStringValue(
                field.name,
                ($event.target as HTMLTextAreaElement).value,
              )
            "
            :required="field.required"
          />

          <input
            v-else-if="field.type === 'INTEGER' || field.type === 'DECIMAL'"
            :id="`record-field-${field.id}`"
            v-model="formData[field.name]"
            type="number"
            :step="field.type === 'INTEGER' ? 1 : 'any'"
            :required="field.required"
            :min="field.minValue ?? undefined"
            :max="field.maxValue ?? undefined"
          />

          <input
            v-else-if="field.type === 'BOOLEAN'"
            :id="`record-field-${field.id}`"
            v-model="formData[field.name]"
            type="checkbox"
          />

          <input
            v-else-if="field.type === 'DATE'"
            :id="`record-field-${field.id}`"
            v-model="formData[field.name]"
            type="date"
            :required="field.required"
          />

          <input
            v-else-if="field.type === 'DATETIME'"
            :id="`record-field-${field.id}`"
            v-model="formData[field.name]"
            type="datetime-local"
            :required="field.required"
          />
        </div>

        <button type="button" :disabled="savingRecord" @click="saveRecord">
          {{ savingRecord ? "Saving..." : "Save Record" }}
        </button>

        <button type="button" :disabled="savingRecord" @click="closeCreateForm">
          Cancel
        </button>
      </div>
      <div v-if="loadingRecords" class="status-message">Loading records...</div>

      <div v-else-if="records.length === 0" class="empty-state">
        <h3>No records yet</h3>
        <p>There are no records for this entity.</p>
      </div>
      <div v-else-if="filteredRecords.length === 0" class="empty-state">
        <h3>No matching records</h3>
        <p>Try a different search term.</p>
      </div>
      <div v-else class="records-list">
        <article
          v-for="record in paginatedRecords"
          :key="record.id"
          class="record-card"
        >
          <div class="record-card-header">
            <strong>Record #{{ record.id }}</strong>

            <div class="record-actions">
              <button type="button" @click="openEditForm(record)">Edit</button>

              <button type="button" @click="handleDeleteRecord(record)">
                Delete
              </button>
            </div>
          </div>

          <div class="record-details">
            <div
              v-for="field in selectedEntity?.fields ?? []"
              :key="field.id"
              class="record-field"
            >
              <strong>{{ field.name }}</strong>

              <span
                v-if="
                  record.data[field.name] === null ||
                  record.data[field.name] === undefined
                "
              >
                —
              </span>

              <span v-else-if="field.type === 'BOOLEAN'">
                {{ record.data[field.name] ? "Yes" : "No" }}
              </span>

              <span v-else>
                {{ record.data[field.name] }}
              </span>
            </div>
          </div>
        </article>
      </div>
      <div v-if="filteredRecords.length > 0" class="pagination">
        <div class="pagination-info">
          Showing {{ (currentPage - 1) * pageSize + 1 }} to
          {{ Math.min(currentPage * pageSize, filteredRecords.length) }} of
          {{ filteredRecords.length }} records
        </div>

        <div class="pagination-controls">
          <label for="pageSize">Rows per page:</label>

          <select id="pageSize" v-model.number="pageSize">
            <option :value="10">10</option>
            <option :value="25">25</option>
            <option :value="50">50</option>
            <option :value="100">100</option>
          </select>

          <button
            type="button"
            :disabled="currentPage === 1"
            @click="currentPage--"
          >
            Previous
          </button>

          <span>Page {{ currentPage }} of {{ totalPages }}</span>

          <button
            type="button"
            :disabled="currentPage >= totalPages"
            @click="currentPage++"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.record-manager {
  color: #202938;
}

.page-header {
  margin-bottom: 24px;
}

.page-header h1 {
  margin: 0 0 8px;
  font-size: 28px;
}

.page-header p {
  margin: 0;
  color: #7a8497;
}

.selection-panel {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
  margin-bottom: 24px;
  padding: 24px;
  background: #fff;
  border: 1px solid #e8ebf2;
  border-radius: 12px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.form-group label {
  font-size: 14px;
  font-weight: 600;
}

.form-group select {
  width: 100%;
  padding: 11px 12px;
  border: 1px solid #e8ebf2;
  border-radius: 8px;
  background: #fff;
  color: #202938;
  font: inherit;
}

.records-panel {
  padding: 24px;
  background: #fff;
  border: 1px solid #e8ebf2;
  border-radius: 12px;
}

.records-header,
.record-card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.records-header {
  margin-bottom: 20px;
}

.records-header h2 {
  margin: 0;
  font-size: 18px;
}

.records-header span {
  color: #7a8497;
  font-size: 13px;
}

.records-list {
  display: grid;
  gap: 12px;
}

.record-card {
  padding: 16px;
  border: 1px solid #e8ebf2;
  border-radius: 8px;
}

.record-card pre {
  overflow-x: auto;
  margin: 12px 0 0;
  padding: 12px;
  background: #f6f8fc;
  border-radius: 6px;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  font-size: 13px;
}

.empty-state,
.status-message {
  padding: 28px;
  text-align: center;
  color: #7a8497;
}

.empty-state h3 {
  margin: 0 0 8px;
  color: #202938;
}

.empty-state p {
  margin: 0;
}

.error-message {
  margin-bottom: 20px;
  padding: 12px 16px;
  border-radius: 8px;
  background: #fff0f0;
  color: #b42318;
}

@media (max-width: 760px) {
  .selection-panel {
    grid-template-columns: 1fr;
  }
}
.record-details {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 16px;
  margin-top: 16px;
}

.record-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 12px;
  background: #f8fafc;
  border-radius: 6px;
}

.record-field strong {
  color: #475569;
  font-size: 13px;
}

.record-field span {
  color: #1e293b;
  overflow-wrap: anywhere;
}
.pagination {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 16px;
  margin-top: 20px;
  padding: 16px;
  border-top: 1px solid #e5e7eb;
}

.pagination-info {
  color: #64748b;
  font-size: 14px;
}

.pagination-controls {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.pagination-controls label,
.pagination-controls span {
  color: #475569;
  font-size: 14px;
}

.pagination-controls select {
  padding: 7px 10px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  background: white;
}

.pagination-controls button {
  padding: 7px 12px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  background: white;
  color: #334155;
  cursor: pointer;
}

.pagination-controls button:hover:not(:disabled) {
  background: #f1f5f9;
}

.pagination-controls button:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
</style>
