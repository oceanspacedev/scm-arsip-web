<template>
  <div class="relative min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-[#0b1120] px-4 py-8 font-sans text-slate-800 dark:text-slate-200 transition-colors">
    <!-- Tombol Mode Terang / Malam -->
    <div class="absolute top-4 right-4">
      <button
        type="button"
        class="h-9 w-9 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition-colors shadow-2xs cursor-pointer"
        :title="isDark ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Malam'"
        :aria-label="isDark ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Malam'"
        @click="toggleDark()"
      >
        <Sun v-if="isDark" class="w-4 h-4 text-amber-400" />
        <Moon v-else class="w-4 h-4 text-slate-600" />
      </button>
    </div>

    <Card class="w-full max-w-[460px] rounded-[14px] border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0f172a] shadow-lg transition-colors">
      <!-- ============================================== -->
      <!-- VIEW 1: LOGIN FORM                             -->
      <!-- ============================================== -->
      <template v-if="!isOtpStep">
        <header class="px-6 pt-8 text-center">
          <img :src="'/images/arsip-symbol.svg'" width="64" height="64" alt="Arsip SCM" class="mx-auto size-16 rounded-2xl shadow-md shadow-blue-600/20">
          <h1 class="mt-5 text-balance text-2xl leading-tight font-semibold tracking-tight text-slate-900 dark:text-white">Supply Chain Management</h1>
          <p class="mt-2 text-balance text-sm leading-6 text-slate-500 dark:text-slate-300">{{ loginTab === 'password' ? 'Masuk untuk mengakses arsip dokumen pajak.' : 'Masuk menggunakan nomor WhatsApp terdaftar.' }}</p>
        </header>

        <CardContent class="space-y-5 px-6 pt-7 pb-8 sm:px-8">
          <!-- Error / Pending / Not Registered Alert -->
          <div
            v-if="errorMessage"
            class="p-3.5 rounded-lg border text-xs flex flex-col gap-2 animate-in fade-in duration-150"
            :class="isPendingAlert ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900/60 text-amber-900 dark:text-amber-400' : isNotRegisteredAlert ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-900/60 text-blue-950 dark:text-blue-300' : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-400'"
          >
            <div class="flex items-start gap-2">
              <AlertCircle class="w-4 h-4 shrink-0 mt-0.5" />
              <div class="flex-1 text-xs">
                <p class="font-semibold" v-if="isPendingAlert">Akun Menunggu Persetujuan</p>
                <p class="font-semibold" v-else-if="isNotRegisteredAlert">Nomor Belum Terdaftar</p>
                <p class="mt-0.5 leading-relaxed">{{ errorMessage }}</p>
              </div>
            </div>
          </div>

          <!-- Tab 1: Email & Password Form -->
          <form v-if="loginTab === 'password'" @submit.prevent="handlePasswordSubmit" class="space-y-5">
            <!-- Email Field -->
            <div class="space-y-1.5">
              <label for="login-email" class="block text-sm font-medium text-slate-800 dark:text-slate-200">
                Email
              </label>
              <input
                id="login-email"
                autocomplete="username"
                v-model="email"
                type="email"
                placeholder="nama@email.com"
                required
                class="w-full h-12 px-4 text-base rounded-lg border border-slate-300 dark:border-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/25 focus:outline-hidden transition-all placeholder:text-slate-400 dark:placeholder:text-slate-500 bg-white dark:bg-[#1E293B] text-slate-900 dark:text-white"
              />
            </div>

            <!-- Password Field (Lupa password removed) -->
            <div class="space-y-1.5">
              <label for="login-password" class="block text-sm font-medium text-slate-800 dark:text-slate-200">
                Password
              </label>
              <div class="relative">
                <input
                  id="login-password"
                  autocomplete="current-password"
                  v-model="password"
                  :type="showPassword ? 'text' : 'password'"
                  placeholder="••••••••"
                  required
                  class="w-full h-12 px-4 pr-11 text-base rounded-lg border border-slate-300 dark:border-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/25 focus:outline-hidden transition-all placeholder:text-slate-400 dark:placeholder:text-slate-500 bg-white dark:bg-[#1E293B] text-slate-900 dark:text-white"
                />
                <button
                  type="button"
                  class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 cursor-pointer p-0.5"
                  :aria-label="showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'"
                  @click="showPassword = !showPassword"
                >
                  <EyeOff v-if="showPassword" class="w-4 h-4" />
                  <Eye v-else class="w-4 h-4" />
                </button>
              </div>
            </div>

            <!-- Remember Me -->
            <div class="flex items-center">
              <label class="flex items-center gap-2.5 cursor-pointer text-sm text-slate-600 dark:text-slate-400">
                <input
                  v-model="rememberMe"
                  type="checkbox"
                  class="w-4 h-4 rounded border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-slate-400 cursor-pointer accent-blue-600"
                />
                <span>Ingat saya</span>
              </label>
            </div>

            <!-- Main Blue Button: Masuk -->
            <button
              type="submit"
              class="w-full h-12 rounded-lg font-semibold text-base transition-colors cursor-pointer flex items-center justify-center gap-2 disabled:opacity-70 bg-[#1968df] hover:bg-blue-700 text-white shadow-sm"
              :disabled="isLoading"
            >
              <span v-if="isLoading" class="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin"></span>
              <span v-else>Masuk</span>
            </button>

          </form>

          <!-- Tab 2: WhatsApp OTP Form -->
          <form v-else @submit.prevent="handleWhatsAppSubmit" class="space-y-5">
            <div class="space-y-1.5">
              <label for="login-identifier" class="block text-sm font-medium text-slate-800 dark:text-slate-200">
                Nomor WhatsApp / Email Terdaftar
              </label>
              <input
                id="login-identifier"
                autocomplete="username"
                v-model="identifier"
                type="text"
                placeholder="Contoh: 081224290502"
                required
                class="w-full h-12 px-4 text-base rounded-lg border border-slate-300 dark:border-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/25 focus:outline-hidden transition-all placeholder:text-slate-400 dark:placeholder:text-slate-500 font-mono bg-white dark:bg-[#1E293B] text-slate-900 dark:text-white"
              />
              <p class="text-xs text-slate-500 dark:text-slate-400">
                Kode verifikasi OTP 6-digit akan dikirimkan ke WhatsApp Anda.
              </p>
            </div>

            <button
              type="submit"
              class="w-full h-12 rounded-lg font-semibold text-base transition-colors cursor-pointer flex items-center justify-center gap-2 disabled:opacity-70 bg-[#1968df] hover:bg-blue-700 text-white shadow-sm"
              :disabled="isLoading"
            >
              <span v-if="isLoading" class="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin"></span>
              <span v-else>Kirim Kode OTP</span>
            </button>

          </form>

          <div class="flex items-center gap-4 text-sm text-slate-400 dark:text-slate-500">
            <span class="h-px flex-1 bg-slate-200 dark:bg-slate-800"></span>atau<span class="h-px flex-1 bg-slate-200 dark:bg-slate-800"></span>
          </div>
          <button
            type="button"
            :disabled="isLoading"
            class="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-transparent text-base font-semibold text-slate-800 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors disabled:opacity-70"
            @click="loginTab = loginTab === 'password' ? 'whatsapp' : 'password'; errorMessage = ''"
          >
            <svg v-if="loginTab === 'password'" aria-hidden="true" class="size-5 text-emerald-600 dark:text-emerald-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7">
              <path d="M21 11.6a9 9 0 0 1-13.5 7.8L3 20.8l1.3-4.5A9 9 0 1 1 21 11.6Z"/>
              <path fill="currentColor" stroke="none" d="M8.5 6.8c-.8 0-1.4.9-1.3 1.9.2 2.9 4.2 6.9 7.4 7.3 1 .1 2-.6 2.1-1.4l.1-.8-2.6-1.3-.9 1c-1.4-.6-2.6-1.6-3.4-3.1l.8-1-1.1-2.6z"/>
            </svg>
            <Mail v-else class="size-5" aria-hidden="true" />
            {{ loginTab === 'password' ? 'Masuk dengan WhatsApp' : 'Masuk dengan email' }}
          </button>
        </CardContent>
      </template>

      <!-- ============================================== -->
      <!-- VIEW 2: OTP VERIFICATION SCREEN (shadcn input-otp) -->
      <!-- ============================================== -->
      <template v-else-if="isOtpStep">
        <CardHeader class="pt-6 px-6 sm:px-7 pb-4">
          <div class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-400 text-xs font-semibold mb-2 border border-blue-200 dark:border-blue-900/60 w-fit">
            <Smartphone class="w-3.5 h-3.5" />
            <span>Verifikasi WhatsApp OTP</span>
          </div>
          <CardTitle class="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Masukkan Kode OTP
          </CardTitle>
          <CardDescription class="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Kode verifikasi 6-digit telah dikirimkan ke <strong class="text-slate-800 dark:text-slate-200 font-mono">{{ maskedPhone }}</strong>.
          </CardDescription>
        </CardHeader>

        <CardContent class="px-6 sm:px-7 pb-7 space-y-4">
          <div
            v-if="errorMessage"
            class="p-3 bg-rose-50 dark:bg-rose-950/40 rounded-lg border border-rose-200 dark:border-rose-900/60 text-xs text-rose-700 dark:text-rose-400 flex items-center gap-2"
          >
            <AlertCircle class="w-4 h-4 shrink-0" />
            <span>{{ errorMessage }}</span>
          </div>

          <form @submit.prevent="handleOtpVerify" class="space-y-5">
            <div class="space-y-3 flex flex-col items-center">
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 text-center">
                Kode Verifikasi (6 Angka)
              </label>

              <!-- Official shadcn-vue InputOTP Component -->
              <InputOTP
                v-model="otpInput"
                :maxlength="6"
                @complete="handleOtpVerify"
              >
                <InputOTPGroup>
                  <InputOTPSlot :index="0" />
                  <InputOTPSlot :index="1" />
                  <InputOTPSlot :index="2" />
                </InputOTPGroup>
                <InputOTPSeparator />
                <InputOTPGroup>
                  <InputOTPSlot :index="3" />
                  <InputOTPSlot :index="4" />
                  <InputOTPSlot :index="5" />
                </InputOTPGroup>
              </InputOTP>
            </div>

            <button
              type="submit"
              class="w-full h-10 rounded-lg font-medium text-sm transition-colors cursor-pointer flex items-center justify-center gap-2 disabled:opacity-70 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700"
              :disabled="isLoading || otpInput.length < 6"
            >
              <span v-if="isLoading" class="w-4 h-4 border-2 border-slate-300 border-t-slate-600 rounded-full animate-spin"></span>
              <span v-else>Verifikasi & Masuk</span>
            </button>
          </form>

          <div class="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              class="hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer flex items-center gap-1.5"
              @click="backToLoginForm"
            >
              <ArrowLeft class="w-3.5 h-3.5" />
              <span>Ganti Akun</span>
            </button>

            <button
              type="button"
              class="font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer disabled:text-slate-400 dark:disabled:text-slate-600 disabled:no-underline"
              :disabled="resendCooldown > 0"
              @click="handleResendOtp"
            >
              <span v-if="resendCooldown > 0">Kirim Ulang ({{ resendCooldown }}s)</span>
              <span v-else>Kirim Ulang OTP</span>
            </button>
          </div>
        </CardContent>
      </template>
    </Card>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useDark, useToggle } from '@vueuse/core';
import {
  AlertCircle,
  Eye,
  EyeOff,
  ArrowLeft,
  Smartphone,
  Mail,
  Sun,
  Moon,
} from 'lucide-vue-next';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/components/ui/card';
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
  InputOTPSeparator,
} from '@/components/ui/input-otp';
import { useTaxStore } from '../store/taxStore';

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
const activeOtpCode = ref('');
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

    // Login dengan Email & Password langsung masuk tanpa OTP!
    store.loginDirect(credCheck.user);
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
      activeOtpCode.value = otpRes.otp;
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
      activeOtpCode.value = res.otp;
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
