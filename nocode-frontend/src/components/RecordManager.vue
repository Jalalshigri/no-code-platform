<script setup lang="ts">
import { ref, watch, computed } from "vue";
import { getApplications, type Application } from "../services/applicationApi";
import { getEntities, type AppEntity } from "../services/entityApi";
import {
  validateFieldValues,
  validateAllFieldValues,
} from "../utils/form-validator";
import {
  getRecords,
  createRecord,
  updateRecord,
  deleteRecord,
  type AppRecord,
} from "../services/recordApi";
import DynamicForm from "./forms/DynamicForm.vue";

import type {
  DynamicFormSchema,
  DynamicFormValues,
} from "../types/form-schema";
const csvFileInput = ref<HTMLInputElement | null>(null);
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
// function validateRecord(): string | null {
//   const fields = selectedEntity.value?.fields ?? [];

//   for (const field of fields) {
//     const value = formData.value[field.name];

//     // Check required fields
//     if (field.required) {
//       if (
//         value === undefined ||
//         value === null ||
//         (typeof value === "string" && value.trim() === "")
//       ) {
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
//         String(value).length < field.minLength
//       ) {
//         return `${field.name} must contain at least ${field.minLength} characters.`;
//       }

//       if (
//         field.maxLength !== null &&
//         field.maxLength !== undefined &&
//         String(value).length > field.maxLength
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
function validateRecord(): string | null {
  const fields = selectedEntity.value?.fields ?? [];

  return validateFieldValues(fields, formData.value);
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
//     if (value === undefined || value === null || value.trim() === "") {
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

//     // Validate BOOLEAN values
//     if (field.type === "BOOLEAN") {
//       const booleanValue = value.trim().toLowerCase();

//       if (booleanValue !== "true" && booleanValue !== "false") {
//         return `${field.name} must be true or false.`;
//       }
//     }

//     // Validate DATE values (YYYY-MM-DD)
//     if (field.type === "DATE") {
//       const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());

//       if (!dateMatch) {
//         return `${field.name} must use YYYY-MM-DD format.`;
//       }

//       const year = Number(dateMatch[1]);
//       const month = Number(dateMatch[2]);
//       const day = Number(dateMatch[3]);

//       const date = new Date(Date.UTC(year, month - 1, day));

//       if (
//         date.getUTCFullYear() !== year ||
//         date.getUTCMonth() !== month - 1 ||
//         date.getUTCDate() !== day
//       ) {
//         return `${field.name} must be a valid calendar date.`;
//       }
//     }

//     // Validate DATETIME values (YYYY-MM-DDTHH:mm:ss)
//     if (field.type === "DATETIME") {
//       const dateTimeMatch =
//         /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,9}))?$/.exec(
//           value.trim(),
//         );

//       if (!dateTimeMatch) {
//         return `${field.name} must use YYYY-MM-DDTHH:mm:ss format.`;
//       }

//       const year = Number(dateTimeMatch[1]);
//       const month = Number(dateTimeMatch[2]);
//       const day = Number(dateTimeMatch[3]);
//       const hour = Number(dateTimeMatch[4]);
//       const minute = Number(dateTimeMatch[5]);
//       const second = Number(dateTimeMatch[6]);

//       const date = new Date(Date.UTC(year, month - 1, day));

//       if (
//         date.getUTCFullYear() !== year ||
//         date.getUTCMonth() !== month - 1 ||
//         date.getUTCDate() !== day ||
//         hour > 23 ||
//         minute > 59 ||
//         second > 59
//       ) {
//         return `${field.name} must be a valid date and time.`;
//       }
//     }
//   }

//   return null;
// }
//upper replace be below
function validateCSVRow(row: Record<string, string>): string[] {
  const fields = selectedEntity.value?.fields ?? [];

  return validateAllFieldValues(fields, row);
}

async function importRecords() {
  if (importingRecords.value) {
    return;
  }

  const applicationId = selectedApplicationId.value;
  const entityId = selectedEntityId.value;

  // Validate application and entity
  if (!applicationId || !entityId) {
    importError.value = "Please select an application and entity.";
    return;
  }

  // Validate CSV preview
  if (importPreview.value.length === 0) {
    importError.value = "No records available to import.";
    return;
  }

  // Stop import if validation errors exist
  if (importValidationErrors.value.length > 0) {
    importError.value = "Please fix all validation errors before importing.";
    return;
  }

  const totalRows = importPreview.value.length;
  const fields = selectedEntity.value?.fields ?? [];

  let importedCount = 0;
  const failedRows: CSVImportFailure[] = [];

  importError.value = "";
  importSummary.value = null;
  importingRecords.value = true;

  try {
    // Import records sequentially
    for (let index = 0; index < importPreview.value.length; index++) {
      const row = importPreview.value[index];
      const rowNumber = index + 2;

      const recordData: Record<string, unknown> = {};

      try {
        for (const field of fields) {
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
      } catch (error) {
        failedRows.push({
          rowNumber,
          message:
            error instanceof Error
              ? error.message
              : "Unknown error while creating record.",
          data: { ...row },
        });
      }
    }

    // Calculate import summary
    const failedCount = failedRows.length;

    const successRate =
      totalRows > 0 ? Math.round((importedCount / totalRows) * 100) : 0;

    importSummary.value = {
      totalRows,
      importedCount,
      failedCount,
      successRate,
      failedRows,
    };

    // Reload records after import
    try {
      await loadRecords(applicationId, entityId);
    } catch (error) {
      importError.value = `Import completed, but records could not be refreshed. ${
        error instanceof Error ? error.message : "Unknown refresh error."
      }`;
    }

    // Clear the completed import preview
    importPreview.value = [];
    importValidationErrors.value = [];
    selectedCSVFile.value = null;

    // Display completion message
    if (failedCount === 0) {
      importError.value = `Successfully imported all ${importedCount} records.`;
    } else {
      importError.value = `Import completed: ${importedCount} succeeded and ${failedCount} failed.`;
    }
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
function handleDynamicFormSubmit(values: DynamicFormValues) {
  formData.value = values as typeof formData.value;
  saveRecord();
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
interface CSVImportFailure {
  rowNumber: number;
  message: string;
  data: Record<string, string>;
}

interface CSVImportSummary {
  totalRows: number;
  importedCount: number;
  failedCount: number;
  successRate: number;
  failedRows: CSVImportFailure[];
}

const importSummary = ref<CSVImportSummary | null>(null);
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
// function getStringValue(fieldName: string): string {
//   const value = formData.value[fieldName];
//   return typeof value === "string" ? value : "";
// }

// function setStringValue(fieldName: string, value: string) {
//   formData.value[fieldName] = value;
// }

async function resetScreen() {
  if (importingRecords.value) return;

  // Clear the actual file input
  if (csvFileInput.value) {
    csvFileInput.value.value = "";
  }

  // Clear CSV import state
  selectedCSVFile.value = null;
  importPreview.value = [];
  importValidationErrors.value = [];
  importSummary.value = null;
  importError.value = "";

  // Reset records search and pagination
  searchQuery.value = "";
  currentPage.value = 1;

  // Reload records from the backend
  const applicationId = selectedApplicationId.value;
  const entityId = selectedEntityId.value;

  if (applicationId && entityId) {
    await loadRecords(applicationId, entityId);
  }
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

// function downloadFailedRecords() {
//   const failedRows = importSummary.value?.failedRows ?? [];

//   if (failedRows.length === 0) {
//     return;
//   }

//   const fields = selectedEntity.value?.fields ?? [];
//   const headers = fields.map((field) => field.name);

//   const escapeCSV = (value: unknown): string => {
//     const text = String(value ?? "");
//     return `"${text.replace(/"/g, '""')}"`;
//   };

//   const csvRows = [
//     headers.map(escapeCSV).join(","),
//     ...failedRows.map((failedRow) =>
//       headers.map((header) => escapeCSV(failedRow.data[header])).join(","),
//     ),
//   ];

//   const csvContent = "\uFEFF" + csvRows.join("\n");
//   const blob = new Blob([csvContent], {
//     type: "text/csv;charset=utf-8;",
//   });

//   const url = URL.createObjectURL(blob);
//   const link = document.createElement("a");

//   link.href = url;
//   link.download = "failed-records.csv";
//   document.body.appendChild(link);
//   link.click();
//   document.body.removeChild(link);

//   URL.revokeObjectURL(url);
// }

function exportFailedRecordsToCSV() {
  if (
    !selectedEntity.value ||
    !importSummary.value ||
    importSummary.value.failedRows.length === 0
  ) {
    return;
  }

  const fields = selectedEntity.value.fields;

  // Use the original entity field names as CSV headers
  const headers = fields.map((field) => field.name);

  // Escape CSV values safely
  const escapeCSV = (value: unknown): string => {
    const text = String(value ?? "");
    return `"${text.replace(/"/g, '""')}"`;
  };

  // Convert failed records into CSV rows
  const rows = importSummary.value.failedRows.map((failure) => {
    return fields
      .map((field) => failure.data[field.name] ?? "")
      .map(escapeCSV)
      .join(",");
  });

  const csvContent = [headers.map(escapeCSV).join(","), ...rows].join("\r\n");

  // Add UTF-8 BOM for Excel compatibility
  const blob = new Blob(["\uFEFF" + csvContent], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `${selectedEntity.value.name}_failed_records.csv`;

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
  importValidationErrors.value = [];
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

    // Remove completely empty rows
    rows = rows.filter((row) => row.some((value) => value.trim() !== ""));

    if (rows.length < 2) {
      importError.value =
        "The CSV file must contain headers and at least one record.";

      selectedCSVFile.value = null;
      return;
    }

    // Extract and normalize headers
    const headers = rows[0].map((header) => header.trim());

    const normalizedHeaders = headers.map((header) => header.toLowerCase());

    // Check empty headers
    if (headers.some((header) => !header)) {
      importError.value = "CSV column headers cannot be empty.";
      selectedCSVFile.value = null;
      return;
    }

    // Check duplicate headers
    const duplicateHeaders = normalizedHeaders.filter(
      (header, index) => normalizedHeaders.indexOf(header) !== index,
    );

    if (duplicateHeaders.length > 0) {
      importError.value = `Duplicate CSV columns: ${[...new Set(duplicateHeaders)].join(", ")}`;

      selectedCSVFile.value = null;
      return;
    }

    // Expected entity fields
    const expectedHeaders =
      selectedEntity.value?.fields.map((field) => field.name) ?? [];

    const normalizedExpectedHeaders = expectedHeaders.map((header) =>
      header.toLowerCase(),
    );

    // Check missing entity columns

    const missingHeaders = expectedHeaders.filter(
      (header) => !normalizedHeaders.includes(header.toLowerCase()),
    );

    if (missingHeaders.length > 0) {
      importError.value = `Missing CSV columns: ${missingHeaders.join(", ")}`;

      selectedCSVFile.value = null;
      return;
    }

    // Check unexpected columns (Record ID is allowed but ignored)
    const unexpectedHeaders = headers.filter(
      (header) =>
        header.toLowerCase() !== "record id" &&
        !normalizedExpectedHeaders.includes(header.toLowerCase()),
    );

    if (unexpectedHeaders.length > 0) {
      importError.value = `Unexpected CSV columns: ${unexpectedHeaders.join(", ")}`;

      selectedCSVFile.value = null;
      return;
    }

    // Check each row's column count
    const incorrectRows = rows
      .slice(1)
      .map((values, index) => ({
        rowNumber: index + 2,
        actualColumns: values.length,
      }))
      .filter((row) => row.actualColumns !== headers.length);

    if (incorrectRows.length > 0) {
      importError.value = incorrectRows
        .map(
          (row) =>
            `Row ${row.rowNumber}: Expected ${headers.length} columns but found ${row.actualColumns}.`,
        )
        .join("\n");

      selectedCSVFile.value = null;
      return;
    }

    // Prepare CSV preview
    importPreview.value = rows.slice(1).map((values) => {
      return Object.fromEntries(
        headers.map((header, index) => [header, values[index] ?? ""]),
      );
    });

    // Validate individual record values
    importValidationErrors.value = importPreview.value.flatMap((row, index) => {
      const errors = validateCSVRow(row);

      return errors.map((error) => `Row ${index + 2}: ${error}`);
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
const dynamicFormSchema = computed<DynamicFormSchema | null>(() => {
  if (!selectedEntity.value) {
    return null;
  }

  return {
    formName: `${selectedEntity.value.name} Form`,
    entityName: selectedEntity.value.name,
    fields: selectedEntity.value.fields,
  };
});
void loadApplications();
</script>

<template>
  <div class="record-manager">
    <!-- Page Header -->
    <header class="page-header">
      <div>
        <h1>Records</h1>
        <p>Manage the data stored in your application entities.</p>
      </div>
    </header>

    <!-- Application and Entity Selection -->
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

    <!-- General Error -->
    <p v-if="errorMessage" class="error-message">
      {{ errorMessage }}
    </p>

    <!-- Loading Applications or Entities -->
    <div v-if="loadingApplications || loadingEntities" class="status-message">
      Loading...
    </div>

    <!-- No Application Selected -->
    <div v-else-if="selectedApplicationId === ''" class="empty-state">
      <h3>Select an application</h3>
      <p>Choose an application to see its entities and records.</p>
    </div>

    <!-- No Entities Found -->
    <div
      v-else-if="!loadingEntities && entities.length === 0"
      class="empty-state"
    >
      <h3>No entities found</h3>
      <p>Create an entity in Data Models before managing its records.</p>
    </div>

    <!-- No Entity Selected -->
    <div v-else-if="selectedEntityId === ''" class="empty-state">
      <h3>Select an entity</h3>
      <p>Choose an entity to load its records.</p>
    </div>

    <!-- Records Panel -->
    <div v-else class="records-panel">
      <!-- Records Header -->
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

      <!-- CSV Import Section -->
      <div v-if="selectedEntity" class="csv-import-section">
        <h3>Import Records from CSV</h3>

        <!-- CSV File Selection -->
        <input
          ref="csvFileInput"
          type="file"
          accept=".csv,text/csv"
          @change="handleCSVFile"
        />
        <button
          type="button"
          class="btn-secondary"
          @click="resetScreen"
          :disabled="importingRecords"
        >
          Reset Screen
        </button>
        <!-- Import Message -->
        <p
          v-if="importError"
          :class="
            importSummary && importSummary.failedCount === 0
              ? 'import-success-message'
              : 'error-message'
          "
        >
          {{ importError }}
        </p>

        <!-- Selected File -->
        <p v-if="selectedCSVFile">Selected file: {{ selectedCSVFile.name }}</p>

        <!-- Number of Records -->
        <p v-if="importPreview.length > 0">
          {{ importPreview.length }} records ready for preview.
        </p>

        <!-- CSV Preview and Validation -->
        <div v-if="importPreview.length > 0" class="import-preview">
          <!-- Validation Errors -->
          <div
            v-if="importValidationErrors.length > 0"
            class="import-validation-errors"
          >
            <h4>Validation Errors</h4>

            <ul>
              <li v-for="(error, index) in importValidationErrors" :key="index">
                {{ error }}
              </li>
            </ul>
          </div>

          <!-- Validation Success -->
          <p v-else class="import-success-message">
            All CSV records passed validation.
          </p>

          <!-- CSV Preview Heading -->
          <h4>CSV Preview</h4>

          <!-- Preview Table -->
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

          <!-- Import Button -->
          <div class="import-actions">
            <button
              type="button"
              :disabled="
                importingRecords ||
                importPreview.length === 0 ||
                importValidationErrors.length > 0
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

        <!-- CSV Import Summary -->
        <!-- IMPORTANT: Outside import-preview container -->
        <section v-if="importSummary" class="import-summary">
          <h3>CSV Import Summary</h3>
          <button
            v-if="importSummary.failedCount > 0"
            type="button"
            class="btn-secondary"
            @click="exportFailedRecordsToCSV"
          >
            Download Failed Records
          </button>
          <!-- Summary Cards -->
          <div class="import-summary-grid">
            <div class="summary-card">
              <span>Total Records</span>
              <strong>{{ importSummary.totalRows }}</strong>
            </div>

            <div class="summary-card success">
              <span>Successfully Imported</span>
              <strong>{{ importSummary.importedCount }}</strong>
            </div>

            <div class="summary-card failure">
              <span>Failed Records</span>
              <strong>{{ importSummary.failedCount }}</strong>
            </div>

            <div class="summary-card">
              <span>Success Rate</span>
              <strong>{{ importSummary.successRate }}%</strong>
            </div>
          </div>

          <!-- Failed Records -->
          <div
            v-if="importSummary.failedRows.length > 0"
            class="import-failed-rows"
          >
            <h4>Failed Records</h4>

            <table>
              <thead>
                <tr>
                  <th>CSV Row</th>
                  <th>Error Details</th>
                </tr>
              </thead>

              <tbody>
                <tr
                  v-for="failure in importSummary.failedRows"
                  :key="failure.rowNumber"
                >
                  <td>{{ failure.rowNumber }}</td>
                  <td>{{ failure.message }}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <!-- All Records Imported Successfully -->
          <p
            v-if="importSummary.failedCount === 0"
            class="import-success-message"
          >
            All records were imported successfully.
          </p>

          <!-- Partial Import -->
          <p
            v-else-if="importSummary.importedCount > 0"
            class="import-warning-message"
          >
            Import completed with some failed records.
          </p>

          <!-- All Records Failed -->
          <p v-else class="error-message">
            Import failed. No records were imported successfully.
          </p>
        </section>
      </div>

      <!-- Records Search -->
      <div class="records-search">
        <input
          v-model="searchQuery"
          type="search"
          placeholder="Search records..."
          aria-label="Search records"
        />
      </div>

      <!-- Dynamic Create/Edit Form -->
      <DynamicForm
        v-if="showCreateForm && dynamicFormSchema"
        :schema="dynamicFormSchema"
        :initial-values="formData"
        :editing="editingRecordId !== null"
        :saving="savingRecord"
        :error="formError"
        @submit="
          (values: DynamicFormValues) => {
            formData = values as typeof formData;
            saveRecord();
          }
        "
        @cancel="closeCreateForm"
      />

      <!-- Loading Records -->
      <div v-if="loadingRecords" class="status-message">Loading records...</div>

      <!-- No Records -->
      <div v-else-if="records.length === 0" class="empty-state">
        <h3>No records yet</h3>
        <p>There are no records for this entity.</p>
      </div>

      <!-- No Search Results -->
      <div v-else-if="filteredRecords.length === 0" class="empty-state">
        <h3>No matching records</h3>
        <p>Try a different search term.</p>
      </div>

      <!-- Records List -->

      <!-- Records Data Table -->
      <div v-else class="records-table-section">
        <div class="records-table-wrapper">
          <table class="records-table">
            <thead>
              <tr>
                <th class="record-id-column">ID</th>

                <th
                  v-for="field in selectedEntity?.fields ?? []"
                  :key="field.id"
                >
                  {{ field.name }}
                </th>

                <th class="record-actions-column">Actions</th>
              </tr>
            </thead>

            <tbody>
              <template v-for="record in paginatedRecords" :key="record.id">
                <tr>
                  <td class="record-id-cell">#{{ record.id }}</td>

                  <td
                    v-for="field in selectedEntity?.fields ?? []"
                    :key="field.id"
                  >
                    <span
                      v-if="
                        record.data[field.name] === null ||
                        record.data[field.name] === undefined ||
                        record.data[field.name] === ''
                      "
                      class="empty-value"
                    >
                      —
                    </span>

                    <span
                      v-else-if="field.type === 'BOOLEAN'"
                      class="boolean-value"
                      :class="
                        record.data[field.name] ? 'boolean-yes' : 'boolean-no'
                      "
                    >
                      {{ record.data[field.name] ? "Yes" : "No" }}
                    </span>

                    <span v-else class="record-cell-value">
                      {{ record.data[field.name] }}
                    </span>
                  </td>

                  <td class="record-actions-cell">
                    <div class="record-actions">
                      <button
                        type="button"
                        class="action-button edit-button"
                        @click="openEditForm(record)"
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        class="action-button delete-button"
                        @click="handleDeleteRecord(record)"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>

                <!-- Inline Edit Form -->
                <tr
                  v-if="
                    showCreateForm &&
                    editingRecordId === record.id &&
                    dynamicFormSchema
                  "
                  class="edit-form-row"
                >
                  <td :colspan="(selectedEntity?.fields.length ?? 0) + 2">
                    <DynamicForm
                      :schema="dynamicFormSchema"
                      :initial-values="formData"
                      :editing="true"
                      :saving="savingRecord"
                      :error="formError"
                      @submit="handleDynamicFormSubmit"
                      @cancel="closeCreateForm"
                    />
                  </td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Pagination -->
      <div v-if="filteredRecords.length > 0" class="pagination">
        <div class="pagination-info">
          Showing {{ (currentPage - 1) * pageSize + 1 }} to
          {{ Math.min(currentPage * pageSize, filteredRecords.length) }}
          of {{ filteredRecords.length }} records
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

          <span> Page {{ currentPage }} of {{ totalPages }} </span>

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

.import-summary {
  margin-top: 24px;
  padding: 20px;
  border: 1px solid #dce2ea;
  border-radius: 10px;
  background: #ffffff;
}

.import-summary h3 {
  margin: 0 0 18px;
  font-size: 18px;
}

.import-summary-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.summary-card {
  padding: 16px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.summary-card span {
  color: #64748b;
  font-size: 13px;
}

.summary-card strong {
  font-size: 25px;
  color: #1e293b;
}

.summary-card.success strong {
  color: #15803d;
}

.summary-card.failure strong {
  color: #dc2626;
}

.import-failed-rows {
  margin-top: 24px;
}

.import-failed-rows h4 {
  margin-bottom: 12px;
}

.import-failed-rows table {
  width: 100%;
  border-collapse: collapse;
}

.import-failed-rows th,
.import-failed-rows td {
  padding: 10px;
  border-bottom: 1px solid #e2e8f0;
  text-align: left;
  font-size: 13px;
}

.import-failed-rows th {
  background: #f8fafc;
}

.import-failed-rows td:last-child {
  color: #dc2626;
}

@media (max-width: 768px) {
  .import-summary-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
.import-success-message {
  color: #15803d;
  background: #f0fdf4;
  border: 1px solid #bbf7d0;
  padding: 12px 16px;
  border-radius: 8px;
}

.import-warning-message {
  color: #b45309;
  background: #fffbeb;
  border: 1px solid #fde68a;
  padding: 12px 16px;
  border-radius: 8px;
}
.edit-form-row td {
  padding: 20px;
  background: #f8fafc;
  white-space: normal;
}

/* Responsive layout */

/* ==========================================
   Modern Records Data Table
========================================== */

.records-table-section {
  width: 100%;
  margin-top: 20px;
}

.records-table-wrapper {
  width: 100%;
  overflow-x: auto;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  background: #ffffff;
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
}

.records-table {
  width: 100%;
  min-width: 1100px;
  border-collapse: separate;
  border-spacing: 0;
  text-align: left;
}

.records-table thead th {
  position: sticky;
  top: 0;
  z-index: 1;
  padding: 15px 16px;
  background: #f1f5f9;
  color: #475569;
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.045em;
  white-space: nowrap;
  border-bottom: 1px solid #dce3ed;
}

.records-table tbody td {
  padding: 14px 16px;
  color: #334155;
  font-size: 13px;
  vertical-align: middle;
  border-bottom: 1px solid #edf0f5;
  white-space: nowrap;
}

.records-table tbody tr:not(.edit-form-row) {
  background: #ffffff;
  transition: background 0.2s ease;
}

.records-table tbody tr:not(.edit-form-row):hover {
  background: #f5f8ff;
}

.records-table tbody tr:last-child td {
  border-bottom: none;
}

.record-id-column {
  width: 85px;
}

.record-id-cell {
  color: #2563eb !important;
  font-weight: 700;
}

.record-cell-value {
  display: block;
  max-width: 220px;
  overflow: hidden;
  text-overflow: ellipsis;
}

.empty-value {
  color: #94a3b8;
}

.boolean-value {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 42px;
  padding: 5px 10px;
  border-radius: 20px;
  font-size: 11px;
  font-weight: 600;
}

.boolean-yes {
  color: #15803d;
  background: #dcfce7;
}

.boolean-no {
  color: #64748b;
  background: #f1f5f9;
}

.record-actions-column {
  min-width: 150px;
  text-align: center;
  background: #f1f5f9;
}

.record-actions-cell {
  text-align: center;
}

.record-actions {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 8px;
}

.action-button {
  padding: 7px 12px;
  border: 1px solid;
  border-radius: 6px;
  background: #ffffff;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
}

.edit-button {
  color: #2563eb;
  border-color: #bfdbfe;
}

.edit-button:hover {
  background: #eff6ff;
  border-color: #60a5fa;
}

.delete-button {
  color: #dc2626;
  border-color: #fecaca;
}

.delete-button:hover {
  background: #fef2f2;
  border-color: #f87171;
}

.edit-form-row td {
  padding: 24px;
  background: #f8fafc;
  white-space: normal;
}

/* Search field */

.records-search {
  margin: 16px 0;
}

.records-search input {
  width: 100%;
  max-width: 360px;
  padding: 11px 14px;
  border: 1px solid #dce3ed;
  border-radius: 8px;
  background: #ffffff;
  color: #1e293b;
  font-size: 14px;
  outline: none;
}

.records-search input:focus {
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

/* Responsive */

@media (max-width: 760px) {
  .records-table-wrapper {
    border-radius: 8px;
  }

  .records-table {
    min-width: 1100px;
  }

  .record-actions {
    flex-direction: column;
  }

  .records-search input {
    max-width: 100%;
  }
}

</style>
