<template>
    <div class="setting-select rounded-sm no-scroll">
        <div
            v-for="option in optionsWithActive"
            :key="option.title"
            class="option"
            :class="{ active: option.active }"
            @click="setterFn(option.value)"
        >
            {{ option.title }}
        </div>
    </div>
</template>

<script setup lang="ts">
import { SettingOption } from "@/interfaces/settings";
import { computed } from "vue";

const props = defineProps<{
    options: SettingOption[] | undefined;
    source: () => string;
    setterFn: (value: any) => void;
}>();

const optionsWithActive = computed(() => {
    return props.options?.map(option => {
        return {
            ...option,
            active: option.value === props.source(),
        };
    });
});
</script>

<style lang="scss">
.setting-select {
    display: flex;
    background-color: var(--color-neutral-900);
    border: var(--layout-panel-border);

    .option {
        font-weight: 500;
        padding: 0.5rem;
        cursor: pointer;
        user-select: none;
        min-width: 4rem;
        text-align: center;
        color: var(--color-neutral-300);
        transition: background-color 0.2s ease-out, color 0.2s ease-out;
    }

    .option.active {
        background-color: var(--color-neutral-700);
        color: var(--color-neutral-white);
    }
}
</style>
