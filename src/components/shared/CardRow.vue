<template>
    <div class="cardlistrow">
        <component :is="item.component" v-for="item in items" :key="item.key" v-bind="item.props" class="hlistitem" />
    </div>
</template>

<script setup lang="ts">
import { Album, Artist } from '@/interfaces'
import AlbumCard from './AlbumCard.vue'
import ArtistCard from './ArtistCard.vue'
import { computed } from 'vue'

const props = defineProps<{
    items: Album[] | Artist[]
}>()

const items = computed(() => {
    return props.items.map((item: any) => {
        const i = {
            component: <any>null,
            props: {},
            key: '',
        }

        if (item['type'] === 'artist' || ('artisthash' in item && !('albumhash' in item))) {
            i.component = ArtistCard
            i.key = item.artisthash
            i.props = {
                artist: item,
            }
        } else if ('albumhash' in item) {
            i.component = AlbumCard
            i.key = item.albumhash
            i.props = {
                album: item,
            }
        }

        return i
    })
})
</script>

<style lang="scss">
.cardlistrow {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax($cardwidth, 1fr));
    padding-bottom: 2rem;
    z-index: -1;

    @include mediumPhones {
        grid-template-columns: repeat(auto-fill, minmax(9rem, 1fr));
    }
}
</style>
