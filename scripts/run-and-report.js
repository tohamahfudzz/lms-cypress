
const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");
const ExcelJS = require("exceljs");

const ROOT = path.join(__dirname, "..");
const REPORT_DIR = path.join(ROOT, "reports", "mochawesome");
const EXCEL_DIR = path.join(ROOT, "reports", "excel");
const EXCEL_FILE = path.join(EXCEL_DIR, "LMS_Test_Report.xlsx");
const MERGED_FILE = path.join(REPORT_DIR, "merged.json");

function run(command, args) {
  return spawnSync(command, args, {
    cwd: ROOT,
    stdio: "inherit",
    shell: process.platform === "win32"
  });
}

function cleanDirectory(directory) {
  fs.rmSync(directory, { recursive: true, force: true });
  fs.mkdirSync(directory, { recursive: true });
}

function collectTests(suites, rows = []) {
  for (const suite of suites || []) {
    const suiteName = suite.title || "";

    for (const test of suite.tests || []) {
      const title = test.title || "";
      const fullTitle = `${suiteName} ${test.fullTitle || title}`.trim();

      const match = fullTitle.match(/TC-\d+/i);
      const roleMatch = fullTitle.match(/\b(admin|pengajar|siswa)\b/i);

      const status =
        test.state === "passed" ? "PASS" :
        test.state === "failed" ? "FAIL" :
        "PENDING";

      rows.push({
        id: match ? match[0].toUpperCase() : "-",
        role: roleMatch ? roleMatch[0].toUpperCase() : "UMUM",
        feature: suiteName || "Pengujian LMS",
        scenario: title,
        expected: "-",
        actual:
          status === "PASS"
            ? "Pengujian berhasil memenuhi assertion."
            : status === "FAIL"
              ? "Pengujian gagal memenuhi assertion."
              : "Pengujian belum dijalankan.",
        status,
        duration: test.duration || 0,
        error: test.err?.message || ""
      });
    }

    collectTests(suite.suites, rows);
  }

  return rows;
}

async function createExcel(report) {
  const workbook = new ExcelJS.Workbook();

  workbook.creator = "LMS Cypress Testing";
  workbook.created = new Date();

  const tests = collectTests(
    (report.results || []).flatMap(result => result.suites || [])
  );

  const passed = tests.filter(t => t.status === "PASS").length;
  const failed = tests.filter(t => t.status === "FAIL").length;
  const pending = tests.filter(t => t.status === "PENDING").length;
  const total = tests.length;

  // SHEET 1: RINGKASAN
  const summary = workbook.addWorksheet("Ringkasan");

  summary.addRows([
    ["LAPORAN PENGUJIAN SISTEM LMS"],
    ["Tanggal Pengujian", new Date().toLocaleString("id-ID")],
    ["Total Test Case", total],
    ["Passed", passed],
    ["Failed", failed],
    ["Pending", pending],
    [
      "Persentase Keberhasilan",
      total ? `${(passed / total * 100).toFixed(2)}%` : "0%"
    ],
    [],
    ["Role", "Total", "Passed", "Failed", "Pending"]
  ]);

  for (const role of ["ADMIN", "PENGAJAR", "SISWA", "UMUM"]) {
    const roleTests = tests.filter(t => t.role === role);

    summary.addRow([
      role,
      roleTests.length,
      roleTests.filter(t => t.status === "PASS").length,
      roleTests.filter(t => t.status === "FAIL").length,
      roleTests.filter(t => t.status === "PENDING").length
    ]);
  }

  summary.mergeCells("A1:E1");
  summary.getRow(1).font = { bold: true, size: 16 };
  summary.getRow(9).font = { bold: true };

  summary.getColumn(1).width = 28;
  summary.getColumn(2).width = 22;
  summary.getColumn(3).width = 15;
  summary.getColumn(4).width = 15;
  summary.getColumn(5).width = 15;

  // SHEET 2: DETAIL PENGUJIAN
  const detail = workbook.addWorksheet("Detail Pengujian");

  detail.columns = [
    { header: "ID Test Case", key: "id", width: 15 },
    { header: "Role", key: "role", width: 15 },
    { header: "Fitur", key: "feature", width: 30 },
    { header: "Skenario Pengujian", key: "scenario", width: 55 },
    { header: "Hasil yang Diharapkan", key: "expected", width: 35 },
    { header: "Hasil Aktual", key: "actual", width: 45 },
    { header: "Status", key: "status", width: 15 },
    { header: "Durasi (ms)", key: "duration", width: 15 },
    { header: "Pesan Error", key: "error", width: 55 }
  ];

  detail.addRows(tests);

  detail.getRow(1).font = { bold: true };
  detail.getRow(1).alignment = {
    vertical: "middle",
    wrapText: true
  };

  detail.views = [{ state: "frozen", ySplit: 1 }];

  detail.autoFilter = {
    from: "A1",
    to: "I1"
  };

  detail.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;

    row.alignment = {
      vertical: "top",
      wrapText: true
    };

    const statusCell = row.getCell(7);

    if (statusCell.value === "PASS") {
      statusCell.font = {
        color: { argb: "FF008000" },
        bold: true
      };
    } else if (statusCell.value === "FAIL") {
      statusCell.font = {
        color: { argb: "FFFF0000" },
        bold: true
      };
    }
  });

  // SHEET 3: STATISTIK ROLE
  const roleSheet = workbook.addWorksheet("Statistik Role");

  roleSheet.addRow([
    "Role",
    "Total Pengujian",
    "Passed",
    "Failed",
    "Pending"
  ]);

  for (const role of ["ADMIN", "PENGAJAR", "SISWA", "UMUM"]) {
    const items = tests.filter(t => t.role === role);

    roleSheet.addRow([
      role,
      items.length,
      items.filter(t => t.status === "PASS").length,
      items.filter(t => t.status === "FAIL").length,
      items.filter(t => t.status === "PENDING").length
    ]);
  }

  roleSheet.getRow(1).font = { bold: true };

  roleSheet.columns.forEach(col => {
    col.width = 20;
  });

  fs.mkdirSync(EXCEL_DIR, { recursive: true });

  await workbook.xlsx.writeFile(EXCEL_FILE);

  console.log("\nLaporan Excel berhasil dibuat:");
  console.log(EXCEL_FILE);

  console.log(
    `Total: ${total} | PASS: ${passed} | FAIL: ${failed} | PENDING: ${pending}`
  );
}

async function main() {
  cleanDirectory(REPORT_DIR);
  cleanDirectory(EXCEL_DIR);

  console.log("\n=== MENJALANKAN CYPRESS ===\n");

  const cypressResult = run("npx", [
    "cypress",
    "run",
    "--reporter",
    "mochawesome",
    "--reporter-options",
    "reportDir=reports/mochawesome,overwrite=false,html=false,json=true"
  ]);

  const files = fs.readdirSync(REPORT_DIR)
    .filter(file => file.endsWith(".json"))
    .filter(file => file !== "merged.json")
    .map(file => path.join(REPORT_DIR, file));

  if (files.length === 0) {
    console.error("Tidak ada hasil JSON dari Cypress.");
    process.exitCode = 1;
    return;
  }

  console.log("\n=== MENGGABUNGKAN HASIL PENGUJIAN ===\n");

  const mergeResult = run("npx", [
    "mochawesome-merge",
    ...files,
    "-o",
    MERGED_FILE
  ]);

  if (mergeResult.status !== 0) {
    console.error("Gagal menggabungkan laporan Mochawesome.");
    process.exitCode = 1;
    return;
  }

  if (!fs.existsSync(MERGED_FILE)) {
    console.error("File hasil penggabungan tidak ditemukan.");
    process.exitCode = 1;
    return;
  }

  const report = JSON.parse(
    fs.readFileSync(MERGED_FILE, "utf8")
  );

  console.log("\n=== MEMBUAT LAPORAN EXCEL ===\n");

  await createExcel(report);

  if (cypressResult.status !== 0) {
    console.log("\nPengujian memiliki kegagalan. Periksa laporan Excel.");
    process.exitCode = 1;
  }
}

main().catch(error => {
  console.error("Gagal membuat laporan:", error);
  process.exitCode = 1;
});
