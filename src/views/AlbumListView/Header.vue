<template>
  <div class="albumlistviewhead">
    <GenericHeader>
      <template #name>{{ headingLabel }}</template>
      <template #description>
        {{ $t('Views.Header.TotalAlbumAndArtists',
          {
            tot: total.toLocaleString(),
            what: headingLabel
          })
        }}
        </template>
    </GenericHeader>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useRoute } from "vue-router";
import GenericHeader from "@/components/shared/GenericHeader.vue";
import { useT } from "@/i18n";
import { Routes } from "@/router";

const props = defineProps<{
  total: number;
}>();

const { t } = useT();
const route = useRoute();

const headingLabel = computed(() => {
  if (route.name == Routes.SoundtrackList) return t("Common.Soundtracks");
  if (route.name == Routes.AlbumList) return t("Common.Album", props.total);
  return t("Common.Artist", props.total);
});
</script>
