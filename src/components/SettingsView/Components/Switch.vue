<template>
  <div class="switch rounded" :class="{ toggled: state }">
    <div class="circle circular"></div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  state: undefined | boolean;
}>();
</script>

<style lang="scss">
.switch {
  height: 1.5rem;
  background-color: var(--color-neutral-700);
  width: 2.5rem;
  padding: $smaller;
  position: relative;
  transition: all 0.25s ease;
  cursor: pointer;

  .circle {
    transition: all 0.25s ease;
    height: 1rem;
    aspect-ratio: 1;
    background-color: var(--color-neutral-300);
    position: absolute;
    left: $smaller;
  }
}

.toggled {
  background-color: var(--color-neutral-white);
  transition-delay: 0.15s;

  .circle {
    background-color: var(--color-background);
    left: calc((100% - ($smaller + 1rem)));
  }
}
</style>
