<script setup>
import Toaster from './components/controls/Toaster.vue'
</script>

<template>
  <div class="dk-app">
    <div class="dk-body">
      <main id="main" class="dk-main">
        <router-view />
      </main>
      <div id="dk-overlays"></div>
    </div>
  </div>
  <Toaster />
</template>
