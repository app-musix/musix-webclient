<template>
  <div class="settingscontent">
    <GenericHeader>
      <template #name>{{ $t('Common.Settings') }}</template>
      <template #description>
        {{ $t('Content.SettingsDesc') }}
      </template>
    </GenericHeader>
    <GenericTabs
      :items="
        visibleCategories.map((g) => ({
          title: categoryTitle(g),
          params: {
            tab: categorySlug(g),
          },
        }))
      "
      :active="(item) => item.params.tab === activeSlug"
      :route="Routes.settings"
    />
    <Group
      v-for="(group, index) in currentTab?.groups"
      :key="group.id || index"
      :group="group"
    />
    <Nav />
    <div class="version t-center">
      <b>MUSIX - v{{ settings.version }}</b>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { Routes } from "@/router";
import { useRoute } from "vue-router";

import { SettingCategory } from "@/interfaces/settings";
import settingGroups from "@/settings";
import useSettings from "@/stores/settings";

import Group from "./Group.vue";
import Nav from "./Nav.vue";
import GenericTabs from "@/components/shared/GenericTabs.vue";
import GenericHeader from "@/components/shared/GenericHeader.vue";

const route = useRoute();
const settings = useSettings();

const visibleCategories = computed(() =>
  settingGroups.filter((g) => (g.show_if ? g.show_if() : true))
);

function categorySlug(category: SettingCategory): string {
  if (category.groups.some((g) => g.id === "folders")) return "library";
  return (category.groups[0]?.id || category.title || "general").toLowerCase();
}

function categoryTitle(category: SettingCategory): string {
  return category.title || category.groups[0]?.title || "";
}

const activeSlug = computed(() => {
  const raw = (route.params.tab as string | undefined)?.toLowerCase();
  if (!raw || raw === "appearance") return "general";
  return raw;
});

const currentTab = computed(() => {
  return (
    visibleCategories.value.find(
      (group) => categorySlug(group) === activeSlug.value
    ) ??
    visibleCategories.value.find((group) => categorySlug(group) === "general") ??
    visibleCategories.value[0]
  );
});
</script>

<style lang="scss">
.settingscontent {
  width: 31rem;
  max-width: 100%;

  .version {
    margin: 2rem auto;
    width: max-content;
    opacity: 0.5;
    font-size: 14px;
  }
}
</style>
