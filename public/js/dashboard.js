const dashboardElement = document.getElementById("dashboard-data");

document.addEventListener("DOMContentLoaded", () => {
  const dataElement = document.getElementById("dashboard-data");

  if (!dataElement || typeof Chart === "undefined") return;

  let data = {};

  try {
    data = JSON.parse(dataElement.textContent);
  } catch (error) {
    console.error("Invalid dashboard chart data:", error);
    return;
  }

  const createChart = (id, config) => {
    const canvas = document.getElementById(id);

    if (!canvas) return;

    new Chart(canvas, config);
  };

  const colors = {
    purple: "#8b5cf6",
    orange: "#f97316",
    blue: "#3b82f6",
    green: "#22c55e",
    red: "#ef4444",
    yellow: "#eab308",
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "bottom",
      },
    },
  };

  // ADMIN DASHBOARD

  createChart("userDistributionChart", {
    type: "doughnut",
    data: {
      labels: ["Players", "Coaches", "Managers"],
      datasets: [
        {
          data: data.userDistribution || [],
          backgroundColor: [colors.orange, colors.purple, colors.blue],
          borderWidth: 0,
        },
      ],
    },
    options: doughnutOptions,
  });

  createChart("accountStatusChart", {
    type: "doughnut",
    data: {
      labels: ["Active", "Pending"],
      datasets: [
        {
          data: data.accountStatus || [],
          backgroundColor: [colors.green, colors.yellow],
          borderWidth: 0,
        },
      ],
    },
    options: doughnutOptions,
  });

  createChart("tournamentChart", {
    type: "bar",
    data: {
      labels: ["Upcoming", "Ongoing", "Completed"],
      datasets: [
        {
          label: "Tournaments",
          data: data.tournaments || [],
          backgroundColor: [colors.blue, colors.orange, colors.green],
          borderRadius: 7,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: { precision: 0 },
        },
      },
    },
  });

  createChart("matchChart", {
    type: "bar",
    data: {
      labels: ["Completed", "Upcoming", "Live"],
      datasets: [
        {
          label: "Matches",
          data: data.matches || [],
          backgroundColor: [colors.green, colors.blue, colors.orange],
          borderRadius: 7,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: { precision: 0 },
        },
      },
    },
  });

  // MANAGER DASHBOARD

  createChart("managerMatchChart", {
    type: "bar",
    data: {
      labels: ["Upcoming", "Completed"],
      datasets: [
        {
          label: "Matches",
          data: data.managerMatches || [],
          backgroundColor: [colors.blue, colors.green],
          borderRadius: 8,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: { precision: 0 },
        },
      },
    },
  });

  // COACH DASHBOARD

  createChart("coachMatchChart", {
    type: "bar",
    data: {
      labels: ["Wins", "Losses", "Draws"],
      datasets: [
        {
          label: "Matches",
          data: data.coachMatches || [],
          backgroundColor: [colors.green, colors.red, colors.yellow],
          borderRadius: 8,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: { precision: 0 },
        },
      },
    },
  });

  createChart("coachPercentageChart", {
    type: "doughnut",
    data: {
      labels: ["Win", "Loss", "Draw"],
      datasets: [
        {
          data: data.coachPercentages || [],
          backgroundColor: [colors.green, colors.red, colors.yellow],
          borderWidth: 0,
        },
      ],
    },
    options: doughnutOptions,
  });

  // PLAYER DASHBOARD

  createChart("playerMatchChart", {
    type: "doughnut",
    data: {
      labels: ["Wins", "Losses", "Draws"],
      datasets: [
        {
          data: data.playerMatches || [],
          backgroundColor: [colors.green, colors.red, colors.yellow],
          borderWidth: 0,
        },
      ],
    },
    options: doughnutOptions,
  });

  createChart("playerRatingChart", {
    type: "line",
    data: {
      labels: (data.playerRatings || []).map((item, index) => {
        if (!item.date) return `Match ${index + 1}`;

        return new Date(item.date).toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
        });
      }),
      datasets: [
        {
          label: "Performance Rating",
          data: (data.playerRatings || []).map((item) => item.rating),
          borderColor: colors.purple,
          backgroundColor: "rgba(139, 92, 246, 0.15)",
          fill: true,
          tension: 0.35,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: {
          beginAtZero: true,
        },
      },
    },
  });

  createChart("playerSportChart", {
    type: "bar",
    data: {
      labels: (data.playerSports || []).map((item) => item.sport),
      datasets: [
        {
          label: "Average Rating",
          data: (data.playerSports || []).map((item) => item.averageRating),
          backgroundColor: colors.orange,
          borderRadius: 7,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: {
          beginAtZero: true,
        },
      },
    },
  });
});
