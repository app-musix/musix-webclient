<template>
  <div class="settingsnav">
    <button @click="resetClient">
      &nbsp;&nbsp; {{ $t('Nav.ResetClient') }} &nbsp;&nbsp;
    </button>
    <!-- No app Android, musix://settings abre os ajustes nativos (endereços, VPN, Bluetooth). -->
    <a v-if="androidAppVersion" href="musix://settings" class="appsettings">
      &nbsp;&nbsp; {{ $t('Nav.AppSettings') }} &nbsp;&nbsp;
    </a>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from "vue-router";
import { androidAppVersion } from "@/utils/androidApp";

const router = useRouter();

const resetClient = () => {
  localStorage.clear();
  router.go(0);
};
</script>

<style lang="scss">
.settingsnav {
  display: flex;
  justify-content: center;
  gap: 1rem;
  margin: 2rem 0 1rem;

  .appsettings {
    display: inline-flex;
    align-items: center;
    padding: 0 1rem;
    border-radius: 0.5rem;
    background: $gray5;
    color: inherit;
  }
}
</style>
