
async function loadDashboard() {
  const message = document.getElementById("loadingMessage");
  const ordersList = document.getElementById("ordersList");

  message.textContent = "Memuat pesanan...";
  ordersList.innerHTML = "";

  // Periksa login
  const { data: userData, error: userError } =
    await supabaseClient.auth.getUser();

  if (userError || !userData.user) {
    window.location.href = "admin.html";
    return;
  }

  // Periksa hak akses admin
  const { data: admin, error: adminError } =
    await supabaseClient
      .from("admins")
      .select("user_id")
      .eq("user_id", userData.user.id)
      .maybeSingle();

  if (adminError || !admin) {
    await supabaseClient.auth.signOut();
    window.location.href = "admin.html";
    return;
  }

  // Ambil pesanan
  const { data: orders, error } = await supabaseClient
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    message.textContent = "Gagal memuat pesanan: " + error.message;
    return;
  }
  window.dashboardOrders = orders;
console.log("Data pesanan:", orders);
console.log("Jumlah pesanan:", orders?.length);
  message.textContent = "";

  // Statistik
  document.getElementById("totalOrders").textContent = orders.length;
  document.getElementById("pendingOrders").textContent =
    orders.filter(o => o.status === "Menunggu").length;
  document.getElementById("processingOrders").textContent =
    orders.filter(o => o.status === "Diproses").length;
  document.getElementById("completedOrders").textContent =
    orders.filter(o => o.status === "Selesai").length;
// Laporan keuangan
const completedOrderList = orders.filter(
  order => order.status === "Selesai"
);

const totalRevenue = completedOrderList.reduce(
  (total, order) => total + Number(order.total_price || 0),
  0
);

const now = new Date();

const monthlyRevenue = completedOrderList
  .filter(order => {
    const orderDate = new Date(order.created_at);

    return (
      orderDate.getMonth() === now.getMonth() &&
      orderDate.getFullYear() === now.getFullYear()
    );
  })
  .reduce(
    (total, order) => total + Number(order.total_price || 0),
    0
  );

document.getElementById("totalRevenue").textContent =
  "Rp" + totalRevenue.toLocaleString("id-ID");

document.getElementById("monthlyRevenue").textContent =
  "Rp" + monthlyRevenue.toLocaleString("id-ID");
  // Membuat grafik statistik pesanan
  const statusCounts = {
    Menunggu: orders.filter(o => o.status === "Menunggu").length,
    Diproses: orders.filter(o => o.status === "Diproses").length,
    Selesai: orders.filter(o => o.status === "Selesai").length,
    Dibatalkan: orders.filter(o => o.status === "Dibatalkan").length
  };

  const chartCanvas = document.getElementById("ordersChart");

  if (chartCanvas) {
    if (window.ordersChartInstance) {
      window.ordersChartInstance.destroy();
    }

    window.ordersChartInstance = new Chart(chartCanvas, {
      type: "bar",
      data: {
        labels: Object.keys(statusCounts),
        datasets: [{
          label: "Jumlah Pesanan",
          data: Object.values(statusCounts),
          backgroundColor: [
            "#c49a6c",
            "#8b6548",
            "#6f9475",
            "#b97878"
          ],
          borderRadius: 7,
          barThickness: 45
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              precision: 0
            }
          }
        }
      }
    });
  }



// Grafik pendapatan berdasarkan bulan dan tahun
const monthInput = document.getElementById("revenueMonth");
const yearInput = document.getElementById("revenueYear");

const selectedMonth = monthInput?.value ?? "all";
const selectedYear = Number(yearInput?.value ?? new Date().getFullYear());

const revenueLabels = [];
const revenueData = [];

if (selectedMonth === "all") {
  for (let i = 5; i >= 0; i--) {
    const date = new Date(
      selectedYear,
      new Date().getMonth() - i,
      1
    );

    revenueLabels.push(
      date.toLocaleDateString("id-ID", {
        month: "short",
        year: "numeric"
      })
    );

    const total = orders
      .filter(order => {
        const orderDate = new Date(order.created_at);

        return (
          order.status === "Selesai" &&
          orderDate.getMonth() === date.getMonth() &&
          orderDate.getFullYear() === date.getFullYear()
        );
      })
      .reduce(
        (sum, order) => sum + Number(order.total_price || 0),
        0
      );

    revenueData.push(total);
  }
} else {
  const month = Number(selectedMonth);

  for (let day = 1; day <= new Date(selectedYear, month + 1, 0).getDate(); day++) {
    revenueLabels.push(day.toString());

    const total = orders
      .filter(order => {
        const orderDate = new Date(order.created_at);

        return (
          order.status === "Selesai" &&
          orderDate.getDate() === day &&
          orderDate.getMonth() === month &&
          orderDate.getFullYear() === selectedYear
        );
      })
      .reduce(
        (sum, order) => sum + Number(order.total_price || 0),
        0
      );

    revenueData.push(total);
  }
}

const revenueCanvas = document.getElementById("revenueChart");

if (revenueCanvas) {
  if (window.revenueChartInstance) {
    window.revenueChartInstance.destroy();
  }

  window.revenueChartInstance = new Chart(revenueCanvas, {
    type: "line",
    data: {
      labels: revenueLabels,
      datasets: [{
        label: "Pendapatan",
        data: revenueData,
        borderColor: "#8b6548",
        backgroundColor: "rgba(196, 154, 108, 0.2)",
        fill: true,
        tension: 0.3
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: true
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            callback: value =>
              "Rp" + Number(value).toLocaleString("id-ID")
          }
        }
      }
    }
  });
}

if (orders.length === 0) {
  ordersList.textContent = "Belum ada pesanan masuk.";
  return;
}

// Membuat tabel pesanan
ordersList.innerHTML = `
  <div class="table-wrapper">
    <table class="orders-table">
      <thead>
        <tr>
          <th>Pelanggan</th>
          <th>Layanan</th>
          <th>Halaman</th>
          <th>Biaya</th>
          <th>Status</th>
          <th>Aksi</th>
        </tr>
      </thead>
      <tbody id="ordersTableBody"></tbody>
    </table>
  </div>
`;

const tableBody = document.getElementById("ordersTableBody");

const searchInput = document.getElementById("searchOrder");
const filterStatus = document.getElementById("filterStatus");

const searchText = searchInput
  ? searchInput.value.toLowerCase().trim()
  : "";

const selectedStatus = filterStatus
  ? filterStatus.value
  : "Semua";

const filteredOrders = orders.filter(order => {
  const matchesName = order.customer_name
    .toLowerCase()
    .includes(searchText);

  const matchesStatus =
    selectedStatus === "Semua" ||
    order.status === selectedStatus;

  return matchesName && matchesStatus;
});

filteredOrders.forEach(order => {
  const row = document.createElement("tr");

  // Nama pelanggan
  const customerCell = document.createElement("td");
  customerCell.innerHTML = `
    <strong>${escapeHTML(order.customer_name)}</strong>
    <small>${new Date(order.created_at).toLocaleDateString("id-ID")}</small>
  `;

  // Layanan
  const serviceCell = document.createElement("td");
  serviceCell.textContent = order.service;

  // Halaman
  const pagesCell = document.createElement("td");
  pagesCell.textContent = order.pages;

  // Biaya
  const priceCell = document.createElement("td");
  priceCell.textContent = order.total_price !== null
    ? "Rp" + Number(order.total_price).toLocaleString("id-ID")
    : "Belum ditentukan";

  // Status
  const statusCell = document.createElement("td");
  const statusSelect = document.createElement("select");

  statusSelect.className = "status-select";

  ["Menunggu", "Diproses", "Selesai", "Dibatalkan"].forEach(status => {
    const option = document.createElement("option");
    option.value = status;
    option.textContent = status;
    statusSelect.appendChild(option);
  });

  statusSelect.value = order.status;

  statusSelect.addEventListener("change", async () => {
    const newStatus = statusSelect.value;
    statusSelect.disabled = true;

    const { error: updateError } = await supabaseClient
      .from("orders")
      .update({ status: newStatus })
      .eq("id", order.id);

    if (updateError) {
      alert("Gagal mengubah status: " + updateError.message);
      statusSelect.value = order.status;
      statusSelect.disabled = false;
    } else {
      alert("Status berhasil diperbarui.");
      await loadDashboard();
    }
  });

  statusCell.appendChild(statusSelect);

  // Tombol aksi
  const actionCell = document.createElement("td");
  actionCell.className = "action-cell";

  const whatsappButton = document.createElement("button");
  whatsappButton.textContent = "WhatsApp";
  whatsappButton.className = "action-button whatsapp-button";

  if (order.customer_phone) {
    whatsappButton.addEventListener("click", () => {
      const number = order.customer_phone.replace(/\D/g, "");
      const formattedNumber = number.startsWith("0")
        ? "62" + number.slice(1)
        : number;

      const message = encodeURIComponent(
        "Halo " + order.customer_name +
        ", saya admin Ketik Ind. ingin mengonfirmasi pesanan Anda."
      );

      window.open(
        "https://wa.me/" + formattedNumber + "?text=" + message,
        "_blank"
      );
    });
  } else {
    whatsappButton.disabled = true;
  }

  const downloadButton = document.createElement("button");
  downloadButton.textContent = "Download";
  downloadButton.className = "action-button download-button";

  if (order.file_path) {
    downloadButton.addEventListener("click", async () => {
      downloadButton.disabled = true;
      downloadButton.textContent = "Memuat...";

      const { data, error } = await supabaseClient.storage
  .from("customer-files")
  .createSignedUrl(order.file_path, 60, {
    download: order.file_name || true
  });

if (error) {
  alert("Gagal mengambil file: " + error.message);
} else {
  window.location.href = data.signedUrl;
}

      if (error) {
        alert("Gagal mengambil file: " + error.message);
      } else {
        const response = await fetch(data.signedUrl);
const blob = await response.blob();

const fileUrl = URL.createObjectURL(blob);
const link = document.createElement("a");

link.href = fileUrl;
link.download = order.file_name || "dokumen-pelanggan";

document.body.appendChild(link);
link.click();
link.remove();

URL.revokeObjectURL(fileUrl);
      }

      downloadButton.disabled = false;
      downloadButton.textContent = "Download";
    });
  } else {
    downloadButton.disabled = true;
    downloadButton.textContent = "Tanpa File";
  }

  actionCell.append(whatsappButton, downloadButton);

  row.append(
    customerCell,
    serviceCell,
    pagesCell,
    priceCell,
    statusCell,
    actionCell
  );

  tableBody.appendChild(row);
});

// Mengamankan teks nama pelanggan sebelum dimasukkan ke HTML
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}
   
} // Penutup fungsi loadDashboard

function exportToExcel() {
  const orders = window.dashboardOrders || [];

  const completedOrders = orders.filter(
    order => order.status === "Selesai"
  );

  const reportData = completedOrders.map(order => ({
    "Tanggal": new Date(order.created_at).toLocaleDateString("id-ID"),
    "Nama Pelanggan": order.customer_name,
    "Nomor WhatsApp": order.customer_phone,
    "Layanan": order.service,
    "Jumlah Halaman": order.pages,
    "Total Pendapatan": Number(order.total_price || 0),
    "Status": order.status
  }));

  const worksheet = XLSX.utils.json_to_sheet(reportData);
  const workbook = XLSX.utils.book_new();

  XLSX.utils.book_append_sheet(
    workbook,
    worksheet,
    "Laporan Keuangan"
  );

  XLSX.writeFile(workbook, "Laporan-Keuangan-Ketik-Ind.xlsx");
}

document.getElementById("exportExcelBtn")?.addEventListener(
  "click",
  exportToExcel
);

// Logout
document.getElementById("logoutBtn").addEventListener("click", async () => {
  await supabaseClient.auth.signOut();
  window.location.href = "admin.html";
});

// Pencarian pesanan
document.getElementById("searchOrder")?.addEventListener("input", () => {
  loadDashboard();
});


// Filter status
document.getElementById("filterStatus")?.addEventListener("change", () => {
  loadDashboard();
});

// Filter bulan pendapatan
document.getElementById("revenueMonth")?.addEventListener("change", () => {
  loadDashboard();
});

// Filter tahun pendapatan
document.getElementById("revenueYear")?.addEventListener("change", () => {
  loadDashboard();
});

// Jalankan dashboard
loadDashboard();
