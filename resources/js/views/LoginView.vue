<template>
  <main class="relative flex min-h-svh flex-col items-center bg-[#f8f8f8] px-4 pt-16 pb-6 text-sm text-slate-800 transition-colors sm:pb-16 dark:bg-[#090d16] dark:text-slate-200">
    <button
      type="button"
      class="absolute top-4 right-4 h-8 cursor-pointer rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
      :aria-label="isDark ? 'Beralih ke mode terang' : 'Beralih ke mode gelap'"
      @click="toggleDark()"
    >
      {{ isDark ? 'Mode terang' : 'Mode gelap' }}
    </button>

    <Card class="my-auto w-full max-w-[424px] border-slate-200 px-5 py-7 shadow-sm sm:p-8 dark:bg-slate-900">
      <header class="mb-6 text-center">
        <img :src="'/images/arsip-symbol.svg'" width="48" height="48" alt="Arsip SCM" class="mx-auto mb-4">
        <h1 class="page-title text-balance text-slate-900 max-sm:text-sm max-sm:tracking-wider dark:text-white">
          {{ isOtpStep ? 'Verifikasi WhatsApp' : 'Supply Chain Management' }}
        </h1>
        <p class="text-balance text-slate-500 dark:text-slate-300">
          <template v-if="isOtpStep">Masukkan 6 digit kode yang dikirim ke <strong class="font-medium tabular-nums">{{ maskedPhone }}</strong>.</template>
          <template v-else-if="loginTab === 'password'">Masuk ke arsip dokumen pajak.</template>
          <template v-else>Masuk dengan kode verifikasi WhatsApp.</template>
        </p>
      </header>

      <div
        v-if="errorMessage"
        role="alert"
        class="mb-4 rounded-lg border p-3 text-xs leading-relaxed"
        :class="isPendingAlert ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900/60 text-amber-900 dark:text-amber-400' : isNotRegisteredAlert ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-900/60 text-blue-950 dark:text-blue-300' : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-400'"
      >
        <p v-if="isPendingAlert" class="font-semibold">Akun menunggu persetujuan</p>
        <p v-else-if="isNotRegisteredAlert" class="font-semibold">Nomor belum terdaftar</p>
        <p>{{ errorMessage }}</p>
      </div>

      <template v-if="!isOtpStep">
        <form class="space-y-4" @submit.prevent="loginTab === 'password' ? handlePasswordSubmit() : handleWhatsAppSubmit()">
          <template v-if="loginTab === 'password'">
            <div class="space-y-1.5">
              <label for="login-email" class="block">Email</label>
              <input
                id="login-email"
                v-model="email"
                autocomplete="username"
                type="email"
                placeholder="nama@email.com"
                required
                :class="inputClass"
              />
            </div>

            <div class="space-y-1.5">
              <label for="login-password" class="block">Kata sandi</label>
              <div class="relative">
                <input
                  id="login-password"
                  v-model="password"
                  autocomplete="current-password"
                  :type="showPassword ? 'text' : 'password'"
                  placeholder="••••••••"
                  required
                  :class="inputClass"
                  class="pr-28"
                />
                <button
                  type="button"
                  class="absolute inset-y-0 right-0 cursor-pointer rounded-r-lg px-3 text-xs font-medium text-blue-700 hover:underline dark:text-blue-400"
                  :aria-label="showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'"
                  @click="showPassword = !showPassword"
                >
                  {{ showPassword ? 'Sembunyikan' : 'Tampilkan' }}
                </button>
              </div>
            </div>

            <label class="flex w-fit cursor-pointer items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <input v-model="rememberMe" type="checkbox" class="size-4 cursor-pointer accent-blue-600" />
              Ingat saya
            </label>
          </template>

          <div v-else class="space-y-1.5">
            <label for="login-identifier" class="block">Nomor WhatsApp atau email</label>
            <input
              id="login-identifier"
              v-model="identifier"
              autocomplete="username"
              type="text"
              placeholder="0812 3456 7890"
              required
              :class="inputClass"
            />
            <p class="text-xs text-slate-500 dark:text-slate-400">Kode OTP akan dikirim ke nomor WhatsApp terdaftar.</p>
          </div>

          <button type="submit" :class="submitClass" :disabled="isLoading">
            {{ isLoading ? 'Memproses…' : loginTab === 'password' ? 'Masuk' : 'Kirim kode OTP' }}
          </button>
        </form>

        <div class="my-3.5 flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
          <span class="h-px flex-1 bg-slate-200 dark:bg-slate-700"></span>atau<span class="h-px flex-1 bg-slate-200 dark:bg-slate-700"></span>
        </div>
        <button
          type="button"
          :disabled="isLoading"
          class="h-11 w-full cursor-pointer rounded-lg border border-slate-300 text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-70 dark:border-slate-700 dark:text-white dark:hover:bg-slate-800"
          @click="loginTab = loginTab === 'password' ? 'whatsapp' : 'password'; errorMessage = ''"
        >
          {{ loginTab === 'password' ? 'Masuk dengan WhatsApp' : 'Masuk dengan email' }}
        </button>
      </template>

      <template v-else>
        <form @submit.prevent="handleOtpVerify" class="space-y-5">
          <div class="flex justify-center">
            <InputOTP
              v-model="otpInput"
              :maxlength="6"
              aria-label="Kode verifikasi 6 digit"
              container-class="gap-1 sm:gap-2"
              @complete="handleOtpVerify"
            >
              <InputOTPGroup>
                <InputOTPSlot v-for="i in 3" :key="i" :index="i - 1" class="w-[min(10vw,2.75rem)]" />
              </InputOTPGroup>
              <InputOTPSeparator class="px-0" />
              <InputOTPGroup>
                <InputOTPSlot v-for="i in 3" :key="i" :index="i + 2" class="w-[min(10vw,2.75rem)]" />
              </InputOTPGroup>
            </InputOTP>
          </div>

          <button type="submit" :class="submitClass" :disabled="isLoading || otpInput.length < 6">
            {{ isLoading ? 'Memproses…' : 'Verifikasi dan masuk' }}
          </button>
        </form>

        <div class="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4 text-xs dark:border-slate-700">
          <button type="button" class="cursor-pointer text-slate-600 hover:underline dark:text-slate-300" @click="backToLoginForm">
            Ganti akun
          </button>
          <button
            type="button"
            class="cursor-pointer font-medium text-blue-700 hover:underline disabled:text-slate-500 disabled:no-underline dark:text-blue-400 dark:disabled:text-slate-400"
            :disabled="resendCooldown > 0"
            @click="handleResendOtp"
          >
            {{ resendCooldown > 0 ? `Kirim ulang (${resendCooldown} dtk)` : 'Kirim ulang OTP' }}
          </button>
        </div>
      </template>
    </Card>
  </main>
</template>

<script setup>
import { ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useDark, useToggle } from '@vueuse/core';

import { Card } from '@/components/ui/card';
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
  InputOTPSeparator,
} from '@/components/ui/input-otp';
import { useTaxStore } from '../store/taxStore';

const inputClass = 'h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-hidden sm:text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white';
const submitClass = 'h-11 w-full cursor-pointer rounded-lg bg-[#1968df] text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-70';

const isDark = useDark({
  selector: 'html',
  attribute: 'class',
  valueDark: 'dark',
  valueLight: '',
  storageKey: 'scm_taxvault_theme',
});
const toggleDark = useToggle(isDark);

const router = useRouter();
const store = useTaxStore();

// Navigation states
const loginTab = ref('password'); // 'password' | 'whatsapp'
const isOtpStep = ref(false);

// Form models
const email = ref('');
const password = ref('');
const showPassword = ref(false);
const rememberMe = ref(false);

const identifier = ref('');
const otpInput = ref('');
const targetPhone = ref('');
const resendCooldown = ref(0);
let cooldownTimer = null;

const isLoading = ref(false);
const errorMessage = ref('');
const isPendingAlert = ref(false);
const isNotRegisteredAlert = ref(false);

const maskedPhone = computed(() => {
  if (!targetPhone.value) return 'WhatsApp Anda';
  const clean = String(targetPhone.value);
  if (clean.length < 8) return clean;
  return clean.slice(0, 4) + '****' + clean.slice(-4);
});

function backToLoginForm() {
  isOtpStep.value = false;
  errorMessage.value = '';
  isPendingAlert.value = false;
  isNotRegisteredAlert.value = false;
}

function handleForgotPassword() {
  alert('Untuk mereset kata sandi, silakan hubungi Administrator Sistem atau gunakan metode WhatsApp OTP.');
}

// Handler for Tab 1 (Email & Password)
async function handlePasswordSubmit() {
  errorMessage.value = '';
  isPendingAlert.value = false;
  isLoading.value = true;

  try {
    const credCheck = await store.validatePasswordCredentials(email.value, password.value);
    if (!credCheck.success) {
      errorMessage.value = credCheck.message || 'Email atau kata sandi tidak cocok.';
      isPendingAlert.value = !!credCheck.isPending;
      isLoading.value = false;
      return;
    }

    isLoading.value = false;
    router.push('/dashboard');
    return;
  } catch (e) {
    isLoading.value = false;
    errorMessage.value = 'Terjadi kesalahan sistem saat memproses login.';
  }
}

// Handler for Tab 2 (WhatsApp/Email OTP)
async function handleWhatsAppSubmit() {
  errorMessage.value = '';
  isPendingAlert.value = false;
  isNotRegisteredAlert.value = false;
  isLoading.value = true;

  try {
    const otpRes = await store.sendOtp(identifier.value);
    isLoading.value = false;

    if (otpRes.success) {
      targetPhone.value = otpRes.phone;
      isOtpStep.value = true;
      startCooldown();
    } else {
      errorMessage.value = otpRes.message;
      isPendingAlert.value = !!otpRes.isPending;
      isNotRegisteredAlert.value = !!otpRes.notRegistered || (otpRes.message && otpRes.message.toLowerCase().includes('belum terdaftar'));
    }
  } catch (e) {
    isLoading.value = false;
    errorMessage.value = 'Gagal menghubungi server WhatsApp Gateway.';
  }
}

// Handler for Tab 2 (WhatsApp/Email OTP)

// Handler for OTP Verification
async function handleOtpVerify() {
  if (!otpInput.value) {
    errorMessage.value = 'Silakan masukkan 6-digit kode OTP.';
    return;
  }

  errorMessage.value = '';
  isLoading.value = true;

  try {
    const result = await store.verifyOtp(otpInput.value);
    isLoading.value = false;

    if (result.success) {
      router.push('/dashboard');
    } else {
      errorMessage.value = result.message || 'Kode OTP salah atau kedaluwarsa.';
    }
  } catch (e) {
    isLoading.value = false;
    errorMessage.value = 'Terjadi kesalahan saat memverifikasi kode OTP.';
  }
}

// Resend OTP
async function handleResendOtp() {
  if (resendCooldown.value > 0) return;
  const currentTarget = targetPhone.value || email.value || identifier.value;
  isLoading.value = true;
  errorMessage.value = '';

  try {
    const res = await store.sendOtp(currentTarget);
    isLoading.value = false;

    if (res.success) {
      startCooldown();
    } else {
      errorMessage.value = res.message;
    }
  } catch (e) {
    isLoading.value = false;
    errorMessage.value = 'Gagal mengirim ulang kode OTP.';
  }
}

function startCooldown() {
  resendCooldown.value = 60;
  clearInterval(cooldownTimer);
  cooldownTimer = setInterval(() => {
    if (resendCooldown.value > 0) {
      resendCooldown.value--;
    } else {
      clearInterval(cooldownTimer);
    }
  }, 1000);
}
</script>
