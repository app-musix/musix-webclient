<template>
  <div class="albumlistview v-scroll-page">
    <DynamicScroller
      style="height: 100%"
      class="scroller"
      :min-item-size="64"
      :items="scrollerItems"
    >
      <template #default="{ item, index, active }">
        <DynamicScrollerItem
          :item="item"
          :active="active"
          :size-dependencies="[item.props]"
          :data-index="index"
        >
          <component
            :is="item.component"
            :key="index"
            v-bind="item.props"
          ></component>
        </DynamicScrollerItem>
      </template>
    </DynamicScroller>
  </div>
</template>

<script setup lang="ts">
import { Routes } from "@/router";
import { computed, onMounted, watch } from "vue";
import { onBeforeRouteLeave, onBeforeRouteUpdate, useRoute } from "vue-router";

import { useT } from "@/i18n";
import updatePageTitle from "@/utils/updatePageTitle";

import { maxAbumCards } from "@/stores/content-width";
import { useAlbumList, useArtistList, useSoundtrackList } from "@/stores/pages/itemlist";

import Fetcher from "@/components/ArtistView/AlbumsFetcher.vue";
import CardRow from "@/components/shared/CardRow.vue";
import Header from "./Header.vue";
import SortBanner from "@/components/CardListView/SortBanner.vue";

const { t } = useT();
const route = useRoute();
const albumStore = useAlbumList();
const artistStore = useArtistList();
const soundtrackStore = useSoundtrackList();

const activeStore = computed(() => {
  if (route.name == Routes.ArtistList) return artistStore;
  if (route.name == Routes.SoundtrackList) return soundtrackStore;
  return albumStore;
});

const scrollerItems = computed(() => {
  const items = [];
  const store = activeStore.value;
  const isAlbumType = route.name == Routes.AlbumList || route.name == Routes.SoundtrackList;

  items.push(
    ...[
      {
        id: "header",
        component: Header,
        props: {
          total: store.total,
        },
      },
      {
        id: "sortbanner",
        component: SortBanner,
      },
    ]
  );

  const groups = Math.ceil(store.items.length / maxAbumCards.value);
  for (let i = 0; i < groups; i++) {
    items.push({
      id: `${String(route.name)}-${i}`,
      component: CardRow,
      props: {
        type: isAlbumType ? "album" : "artist",
        items: store.items.slice(
          i * maxAbumCards.value,
          (i + 1) * maxAbumCards.value
        ),
      },
    });
  }

  items.push({
    id: Math.random(),
    component: Fetcher,
    props: {
      fetch_callback: () => store.getMoreAlbums(),
      show_text: store.items.length < store.total && store.canFetch,
    },
  });

  return items;
});

function syncPageTitle() {
  if (route.name == Routes.SoundtrackList) {
    updatePageTitle(t("Common.Soundtracks"));
  } else {
    updatePageTitle(t(route.name == Routes.AlbumList ? "Common.Album" : "Common.Artist", 2));
  }
}

onMounted(() => {
  syncPageTitle();
  if (activeStore.value.items.length === 0) activeStore.value.restart();
});

watch(
  () => route.name,
  () => {
    syncPageTitle();
    if (activeStore.value.items.length === 0) activeStore.value.restart();
  }
);

onBeforeRouteUpdate((to, from, next) => {
  const { sortby, reverse } = to.query;
  const nextStore =
    to.name == Routes.ArtistList
      ? artistStore
      : to.name == Routes.SoundtrackList
      ? soundtrackStore
      : albumStore;
  if (sortby) nextStore.setSort(sortby as string);
  if (reverse !== undefined) nextStore.setReverse(reverse == "1");

  next();
  nextStore.restart();
});

onBeforeRouteLeave(() => {
  activeStore.value.clearStore(route.name as string);
});
</script>

<style lang="scss">
.albumlistview {
  height: 100%;
}
</style>
