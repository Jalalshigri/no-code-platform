<script setup lang="ts">
import { ref, watch } from "vue";
import type { Application } from "../services/applicationApi";
import { getEntities } from "../services/entityApi";
import { getRecords } from "../services/recordApi";

const props = defineProps<{
  applications: Application[];
}>();
const emit = defineEmits<{
  (event: "select-application", applicationId: number): void;
}>();
const totalEntities = ref(0);
const totalRecords = ref(0);
const loading = ref(false);
const errorMessage = ref("");

interface DashboardActivity {
  recordId: number;
  applicationName: string;
  entityName: string;
}

interface DashboardApplicationOverview {
  applicationId: number;
  applicationName: string;
  entityCount: number;
  recordCount: number;
}
const applicationOverview = ref<DashboardApplicationOverview[]>([]);
const latestRecords = ref<DashboardActivity[]>([]);
async function loadDashboardStatistics() {
  loading.value = true;
  errorMessage.value = "";

  try {
    const entityResults = await Promise.all(
      props.applications.map(async (application) => {
        const entities = await getEntities(application.id);

        const entityResults = await Promise.all(
          entities.map(async (entity) => {
            const records = await getRecords(application.id, entity.id);

            return {
              entityName: entity.name,
              records: records.map((record) => ({
                recordId: record.id,
                applicationName: application.name,
                entityName: entity.name,
              })),
              recordCount: records.length,
            };
          }),
        );

        return {
          applicationId: application.id,
          applicationName: application.name,
          entityCount: entities.length,
          recordCount: entityResults.reduce(
            (total, entity) => total + entity.recordCount,
            0,
          ),
          activities: entityResults.flatMap((entity) => entity.records),
        };
      }),
    );

    totalEntities.value = entityResults.reduce(
      (total, result) => total + result.entityCount,
      0,
    );

    totalRecords.value = entityResults.reduce(
      (total, result) => total + result.recordCount,
      0,
    );
    applicationOverview.value = entityResults.map((result) => ({
      applicationId: result.applicationId,
      applicationName: result.applicationName,
      entityCount: result.entityCount,
      recordCount: result.recordCount,
    }));
    latestRecords.value = entityResults
      .flatMap((result) => result.activities)
      .sort((a, b) => b.recordId - a.recordId)
      .slice(0, 5);
  } catch (error) {
    errorMessage.value =
      error instanceof Error
        ? error.message
        : "Unable to load dashboard statistics.";
  } finally {
    loading.value = false;
  }
}

watch(
  () => props.applications.map((application) => application.id).join(","),
  (applicationIds) => {
    if (applicationIds) {
      loadDashboardStatistics();
    } else {
      totalEntities.value = 0;
      totalRecords.value = 0;
      latestRecords.value = [];
    }
  },
  { immediate: true },
);
</script>

<template>
  <div class="dashboard-overview">
    <div class="welcome-row">
      <div>
        <p class="eyebrow">YOUR WORKSPACE</p>
        <h1>Dashboard</h1>
        <p class="page-description">
          Overview of your NoCode applications and data.
        </p>
      </div>

      <button
        type="button"
        class="primary-button"
        @click="loadDashboardStatistics"
        :disabled="loading"
      >
        {{ loading ? "Refreshing..." : "Refresh Statistics" }}
      </button>
    </div>

    <p v-if="errorMessage" class="error-message">
      {{ errorMessage }}
    </p>

    <div class="stats-grid">
      <article class="stat-card">
        <div class="stat-top">
          <span>Total Applications</span>
          <span class="stat-icon purple">▦</span>
        </div>
        <strong>{{ applications.length }}</strong>
        <p>Applications in your workspace</p>
      </article>

      <article class="stat-card">
        <div class="stat-top">
          <span>Total Entities</span>
          <span class="stat-icon green">▤</span>
        </div>
        <strong>{{ loading ? "..." : totalEntities }}</strong>
        <p>Data models created</p>
      </article>

      <article class="stat-card">
        <div class="stat-top">
          <span>Total Records</span>
          <span class="stat-icon orange">▣</span>
        </div>
        <strong>{{ loading ? "..." : totalRecords }}</strong>
        <p>Records stored across entities</p>
      </article>
    </div>

    <section class="applications-section">
      <div class="section-heading">
        <div>
          <h2>Recent Applications</h2>
          <p>Applications available in your workspace.</p>
        </div>

        <span class="count-label"> {{ applications.length }} total </span>
      </div>

      <div v-if="applications.length" class="application-grid">
        <article
          v-for="application in applications.slice(0, 5)"
          :key="application.id"
          class="application-card clickable-application-card"
          role="button"
          tabindex="0"
          @click="emit('select-application', application.id)"
          @keydown.enter="emit('select-application', application.id)"
          @keydown.space.prevent="emit('select-application', application.id)"
        >
          <div class="application-card-top">
            <div class="application-icon">▦</div>
          </div>

          <h3>{{ application.name }}</h3>

          <p class="application-description">
            {{ application.description || "No description provided." }}
          </p>

          <div class="application-card-footer">
            <span class="application-id"> App ID: {{ application.id }} </span>
          </div>
        </article>
      </div>

      <div v-else class="empty-state">
        <h3>No applications yet</h3>
        <p>Create your first application to get started.</p>
      </div>
    </section>
    <section class="applications-section">
      <div class="section-heading">
        <div>
          <h2>Recent Activity</h2>
          <p>Latest records across your applications.</p>
        </div>

        <span class="count-label"> {{ latestRecords.length }} records </span>
      </div>

      <div v-if="loading" class="empty-state">Loading recent activity...</div>

      <div v-else-if="latestRecords.length > 0" class="records-table-wrapper">
        <table class="records-table">
          <thead>
            <tr>
              <th>Record ID</th>
              <th>Application</th>
              <th>Entity</th>
            </tr>
          </thead>

          <tbody>
            <tr
              v-for="activity in latestRecords"
              :key="`${activity.applicationName}-${activity.entityName}-${activity.recordId}`"
            >
              <td>#{{ activity.recordId }}</td>
              <td>{{ activity.applicationName }}</td>
              <td>{{ activity.entityName }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-else class="empty-state">
        <h3>No recent activity</h3>
        <p>Records will appear here when available.</p>
      </div>
    </section>
    <section class="applications-section">
      <div class="section-heading">
        <div>
          <h2>Application-wise Overview</h2>
          <p>Entity and record distribution across your applications.</p>
        </div>

        <span class="count-label">
          {{ applicationOverview.length }} applications
        </span>
      </div>

      <div v-if="applicationOverview.length > 0" class="records-table-wrapper">
        <table class="records-table">
          <thead>
            <tr>
              <th>Application ID</th>
              <th>Application Name</th>
              <th>Total Entities</th>
              <th>Total Records</th>
            </tr>
          </thead>

          <tbody>
            <tr
              v-for="application in applicationOverview"
              :key="application.applicationId"
            >
              <td>#{{ application.applicationId }}</td>
              <td>{{ application.applicationName }}</td>
              <td>{{ application.entityCount }}</td>
              <td>{{ application.recordCount }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-else class="empty-state">
        <h3>No application statistics available</h3>
        <p>Application statistics will appear here.</p>
      </div>
    </section>
  </div>
</template>
<style>
/* Dashboard tables */

.records-table-wrapper {
  width: 100%;
  overflow-x: auto;
  margin-top: 16px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
}

.records-table {
  width: 100%;
  min-width: 600px;
  border-collapse: collapse;
  text-align: left;
}

.records-table thead {
  background: #f8fafc;
}

.records-table th {
  padding: 15px 20px;
  color: #475569;
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
  border-bottom: 1px solid #e2e8f0;
}

.records-table td {
  padding: 15px 20px;
  color: #334155;
  font-size: 14px;
  border-bottom: 1px solid #edf0f5;
}

.records-table tbody tr:last-child td {
  border-bottom: none;
}

.records-table tbody tr:hover {
  background: #f8fafc;
}

.records-table th:first-child,
.records-table td:first-child {
  padding-left: 22px;
}

.records-table th:last-child,
.records-table td:last-child {
  padding-right: 22px;
}

/* Dashboard section spacing */

.applications-section {
  margin-top: 30px;
}

.section-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  margin-bottom: 16px;
}

.section-heading h2 {
  margin: 0 0 6px;
  font-size: 18px;
  font-weight: 650;
  color: #1e293b;
}

.section-heading p {
  margin: 0;
  color: #64748b;
  font-size: 13px;
}

.count-label {
  padding: 6px 12px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 7px;
  color: #64748b;
  font-size: 12px;
  white-space: nowrap;
}

@media (max-width: 768px) {
  .section-heading {
    align-items: flex-start;
  }

  .records-table {
    min-width: 550px;
  }
}
.clickable-application-card {
  cursor: pointer;
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease;
}

.clickable-application-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 8px 20px rgba(15, 23, 42, 0.08);
}

.clickable-application-card:focus-visible {
  outline: 2px solid #6366f1;
  outline-offset: 3px;
}
</style>
