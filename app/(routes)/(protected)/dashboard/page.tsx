"use client";

import { useEffect, useState } from "react";
import { useAuthContext } from "@/components/providers/AuthProvider";
import {
  WelcomeHeader,
  TodaysTasks,
  UpcomingEvents,
  Alerts,
  QuickActions,
} from "@/components/dashboard";

// Household address data
const HOUSEHOLD_ADDRESS = {
  street: "7846 S Fairfax Ct",
  city: "Centennial",
  state: "CO",
  zipCode: "80122",
};

interface WeatherData {
  temp: number;
  condition: string;
}

export default function DashboardPage() {
  const { user } = useAuthContext();
  const [weather, setWeather] = useState<WeatherData | null>(null);

  const firstName = user?.displayName?.split(" ")[0] || "there";

  // Fetch weather based on location
  useEffect(() => {
    async function fetchWeather() {
      try {
        // Using Open-Meteo API (free, no API key required)
        // Coordinates for Centennial, CO 80122
        const lat = 39.5789;
        const lon = -104.9519;
        const response = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&temperature_unit=fahrenheit`
        );
        const data = await response.json();

        if (data.current) {
          const temp = Math.round(data.current.temperature_2m);
          const weatherCode = data.current.weather_code;

          // Map weather codes to conditions
          let condition = "sunny";
          if (weatherCode >= 1 && weatherCode <= 3) condition = "cloudy";
          else if (weatherCode >= 45 && weatherCode <= 48) condition = "foggy";
          else if (weatherCode >= 51 && weatherCode <= 67) condition = "rainy";
          else if (weatherCode >= 71 && weatherCode <= 77) condition = "snowy";
          else if (weatherCode >= 80 && weatherCode <= 99) condition = "stormy";

          setWeather({ temp, condition });
        }
      } catch (error) {
        // Fallback weather if API fails
        setWeather({ temp: 45, condition: "sunny" });
      }
    }

    fetchWeather();
  }, []);

  return (
    <div className="min-h-screen bg-cream-50">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Welcome Header */}
        <WelcomeHeader
          userName={firstName}
          householdName={HOUSEHOLD_ADDRESS.street}
          weatherTemp={weather?.temp}
          weatherCondition={weather?.condition}
        />

        {/* Quick Actions */}
        <section className="mt-8">
          <QuickActions variant="grid" />
        </section>

        {/* Main Content Grid */}
        <div className="mt-8 grid gap-8 lg:grid-cols-3">
          {/* Left Column - Tasks */}
          <div className="lg:col-span-2">
            <TodaysTasks />
          </div>

          {/* Right Column - Alerts & Events */}
          <div className="space-y-8">
            <Alerts />
            <UpcomingEvents />
          </div>
        </div>

        {/* Stats Section */}
        <section className="mt-12">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="font-serif text-xl text-charcoal-900">
              Household Overview
            </h2>
            <span className="text-sm text-charcoal-500">This month</span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Tasks Completed"
              value={24}
              change={+12}
              icon="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
            <StatCard
              label="Maintenance Items"
              value={8}
              change={-2}
              icon="M11.42 15.17L17.25 21A2.652 2.652 0 0021 17.25l-5.877-5.877M11.42 15.17l2.496-3.03c.317-.384.74-.626 1.208-.766M11.42 15.17l-4.655 5.653a2.548 2.548 0 11-3.586-3.586l6.837-5.63m5.108-.233c.55-.164 1.163-.188 1.743-.14a4.5 4.5 0 004.486-6.336l-3.276 3.277a3.004 3.004 0 01-2.25-2.25l3.276-3.276a4.5 4.5 0 00-6.336 4.486c.091 1.076-.071 2.264-.904 2.95l-.102.085m-1.745 1.437L5.909 7.5H4.5L2.25 3.75l1.5-1.5L7.5 4.5v1.409l4.26 4.26m-1.745 1.437l1.745-1.437m6.615 8.206L15.75 15.75M4.867 19.125h.008v.008h-.008v-.008z"
            />
            <StatCard
              label="Documents"
              value={47}
              change={+3}
              icon="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"
            />
            <StatCard
              label="Upcoming Events"
              value={5}
              change={0}
              icon="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5"
            />
          </div>
        </section>
      </div>
    </div>
  );
}

// Stats Card Component
function StatCard({
  label,
  value,
  change,
  icon,
}: {
  label: string;
  value: number;
  change: number;
  icon: string;
}) {
  return (
    <div className="rounded-sm border border-cream-200 bg-white p-6 shadow-editorial">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-charcoal-500">{label}</p>
          <p className="mt-2 font-serif text-3xl text-charcoal-900">{value}</p>
        </div>
        <div className="rounded-full bg-cream-100 p-2">
          <svg
            className="h-5 w-5 text-charcoal-600"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.5}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d={icon} />
          </svg>
        </div>
      </div>
      {change !== 0 && (
        <div className="mt-4 flex items-center gap-1">
          {change > 0 ? (
            <>
              <svg
                className="h-4 w-4 text-sage-500"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4.5 15.75l7.5-7.5 7.5 7.5"
                />
              </svg>
              <span className="text-sm text-sage-600">+{change}%</span>
            </>
          ) : (
            <>
              <svg
                className="h-4 w-4 text-terracotta-500"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M19.5 8.25l-7.5 7.5-7.5-7.5"
                />
              </svg>
              <span className="text-sm text-terracotta-600">{change}%</span>
            </>
          )}
          <span className="text-sm text-charcoal-400">vs last month</span>
        </div>
      )}
    </div>
  );
}
