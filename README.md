# Kanban Board - Neumorphism Style

Proyek papan Kanban interaktif yang dibangun menggunakan **Next.js App Router**, **TypeScript**, **Tailwind CSS**, komponen **Shadcn/UI**, backend **Hono** (`/api/tasks`), dan manajemen status **Zustand** (`useKanbanStore`). Seluruh antarmuka dikembangkan dengan konsep desain **Neumorphism (Soft UI)** yang modern, taktil, dan elegan.

---

## 🎨 Konsep UI: Neumorphism (Soft UI)
Antarmuka menerapkan estetika bayangan ganda (*dual-shadow system*):
- **Permukaan Cembung (Extruded / Raised Surface)**: Bayangan terang (`#ffffff`) pada sudut kiri atas dan bayangan gelap lembut (`#cad3df`) pada sudut kanan bawah untuk menciptakan efek timbul yang nyata pada kartu dan tombol.
- **Permukaan Cekung (Inset / Concave Surface)**: Bayangan `inset` pada kotak input teks, filter dropdown, dan drop-zone ketika kartu digeser.
- **Micro-interactions & Tactile Feedback**: Efek penekanan tombol (*pressed state*) saat diklik serta interaksi Drag & Drop kartu antar kolom.

---

## 🚀 Fitur Utama
1. **Papan Kanban 3 Kolom Sesuai Alur Desain**:
   - **To Do**: Daftar tugas yang belum dikerjakan dengan badge penghitung.
   - **In Progress**: Tugas yang sedang aktif dikerjakan.
   - **Done**: Tugas yang telah selesai dikerjakan.
2. **Operasi CRUD Lengkap Terhubung ke Hono API**:
   - **Create (POST /api/tasks)**: Dialog Tambah Task baru dengan input Judul, Deskripsi, Kolom Awal, dan Prioritas (Rendah, Sedang, Tinggi) -> Menghasilkan HTTP `201 Created`.
   - **Read (GET /api/tasks)**: Pengambilan data seluruh tugas saat aplikasi dimuat atau saat tombol refresh ditekan -> Menghasilkan HTTP `200 OK`.
   - **Update (PATCH /api/tasks/:id)**: Dialog Edit Task untuk memperbarui konten & prioritas, serta pemindahan kartu antar kolom -> Menghasilkan HTTP `200 OK`.
   - **Delete (DELETE /api/tasks/:id)**: Dialog Konfirmasi Hapus Task permanen -> Menghasilkan HTTP `200 OK`.
3. **Pencarian & Filter Prioritas Real-Time**:
   - Input pencarian berdasarkan judul dan deskripsi tugas.
   - Filter dropdown per tingkat prioritas (*Semua, Tinggi, Sedang, Rendah*).
4. **Interaksi Drag & Drop & Quick Shift**:
   - Drag & drop kartu antar kolom secara native dengan visual feedback.
   - Tombol panah cepat (*quick chevron*) pada setiap kartu untuk pemindahan instan.
5. **Ringkasan Metrik Cepat**:
   - Kartu statistik total tugas, jumlah tugas per kolom, dan persentase kelulusan/selesai.

---

## 📂 Struktur Proyek

```text
├── app/
│   ├── api/
│   │   └── [[...route]]/
│   │       └── route.ts         # Backend Hono CRUD (/api/tasks) terintegrasi Next.js
│   ├── globals.css              # Custom styling neumorphic & scrollbar
│   ├── layout.tsx               # Root layout
│   └── page.tsx                 # Halaman utama Kanban Board
├── components/
│   ├── kanban/
│   │   ├── KanbanBoard.tsx      # Container utama papan kanban
│   │   ├── KanbanColumn.tsx     # Kolom To Do / In Progress / Done
│   │   ├── KanbanHeader.tsx     # Header tim, statistik, search & filter
│   │   ├── TaskCard.tsx         # Kartu tugas neumorphic dengan dropdown menu
│   │   ├── CreateTaskDialog.tsx # Modal dialog tambah task
│   │   ├── EditTaskDialog.tsx   # Modal dialog edit task
│   │   └── DeleteTaskDialog.tsx # Modal dialog konfirmasi hapus task
│   └── ui/                      # 6 Komponen Shadcn dengan tema Neumorphism
│       ├── badge.tsx
│       ├── button.tsx
│       ├── card.tsx
│       ├── dialog.tsx
│       ├── dropdown-menu.tsx
│       ├── input.tsx
│       ├── select.tsx
│       └── textarea.tsx
├── lib/
│   └── utils.ts                 # Utilitas clsx & twMerge
├── store/
│   └── useKanbanStore.ts        # Zustand Store terhubung ke endpoint Hono API
├── types/
│   └── task.ts                  # Deklarasi tipe TypeScript ketat
└── tailwind.config.ts           # Konfigurasi shadow & color neumorphism
```

---

## 🛠️ Menjalankan Proyek

1. **Jalankan Mode Pengembangan (Dev)**:
   ```bash
   pnpm dev
   # atau
   npm run dev
   ```
   Buka browser di `http://localhost:3000`.

2. **Build untuk Produksi**:
   ```bash
   pnpm run build
   # atau
   npm run build
   ```

3. **Verifikasi CRUD Hono Endpoint**:
   ```bash
   node scripts/test-hono-crud.mjs
   ```
