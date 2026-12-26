<template>
  <div
    class="settingspage content-page"
    style="height: 100%; overflow: auto;"
  >
    <Content />
  </div>
</template>

<script setup lang="ts">
import { onMounted, watch } from "vue";
import { useRoute, useRouter } from "vue-router";

import useSettingsStore from "@/stores/settings";
import { getAllSettings } from "@/requests/settings";
import updatePageTitle from "@/utils/updatePageTitle";
import { Routes } from "@/router";

import Content from "../components/SettingsView/Content.vue";
import { useT } from "@/i18n";

const { t } = useT();
const route = useRoute();
const router = useRouter();

const store = useSettingsStore();

function ensureValidTab() {
  const tab = (route.params.tab as string | undefined)?.toLowerCase();
  if (!tab || tab === "appearance") {
    router.replace({ name: Routes.settings, params: { tab: "general" } });
  }
}

watch(() => route.params.tab, ensureValidTab, { immediate: true });

onMounted(() => {
  updatePageTitle(t('Common.Settings'));
  getAllSettings().then(({ settings }) => {
    store.mapDbSettings(settings);
  });
});
</script>

<style lang="scss">
.settingspage {
  .btn-active {
    background-color: var(--color-neutral-white);
    color: var(--color-background);
    font-weight: 700;

    &:hover {
      background-color: var(--color-neutral-100);
    }
  }
}
</style>
