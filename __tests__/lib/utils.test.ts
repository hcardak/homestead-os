import { cn, formatDate, sleep } from "@/lib/utils";

describe("cn (className merger)", () => {
  it("should merge class names correctly", () => {
    const result = cn("foo", "bar");
    expect(result).toBe("foo bar");
  });

  it("should handle conditional classes", () => {
    const isActive = true;
    const result = cn("base", isActive && "active");
    expect(result).toBe("base active");
  });

  it("should handle falsy values", () => {
    const result = cn("base", false, null, undefined, "end");
    expect(result).toBe("base end");
  });

  it("should merge Tailwind classes correctly", () => {
    const result = cn("px-4 py-2", "px-6");
    expect(result).toBe("py-2 px-6");
  });

  it("should handle object syntax", () => {
    const result = cn("base", { active: true, disabled: false });
    expect(result).toBe("base active");
  });

  it("should handle array syntax", () => {
    const result = cn(["foo", "bar"], "baz");
    expect(result).toBe("foo bar baz");
  });

  it("should handle empty input", () => {
    const result = cn();
    expect(result).toBe("");
  });

  it("should handle complex Tailwind merges", () => {
    const result = cn(
      "text-sm text-gray-500",
      "text-lg",
      "hover:text-gray-700"
    );
    expect(result).toContain("text-lg");
    expect(result).not.toContain("text-sm");
    expect(result).toContain("hover:text-gray-700");
  });
});

describe("formatDate", () => {
  it("should format a Date object", () => {
    const date = new Date("2024-01-15");
    const result = formatDate(date);
    expect(result).toContain("January");
    expect(result).toContain("15");
    expect(result).toContain("2024");
  });

  it("should format a date string", () => {
    const result = formatDate("2024-06-20");
    expect(result).toContain("June");
    expect(result).toContain("20");
    expect(result).toContain("2024");
  });

  it("should handle ISO date strings", () => {
    const result = formatDate("2024-12-25T00:00:00.000Z");
    expect(result).toContain("December");
    expect(result).toContain("2024");
  });
});

describe("sleep", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("should resolve after specified time", async () => {
    const promise = sleep(1000);

    jest.advanceTimersByTime(1000);

    await expect(promise).resolves.toBeUndefined();
  });

  it("should not resolve before specified time", async () => {
    let resolved = false;
    const promise = sleep(1000).then(() => {
      resolved = true;
    });

    jest.advanceTimersByTime(500);
    expect(resolved).toBe(false);

    jest.advanceTimersByTime(500);
    await promise;
    expect(resolved).toBe(true);
  });

  it("should handle zero milliseconds", async () => {
    const promise = sleep(0);
    jest.advanceTimersByTime(0);
    await expect(promise).resolves.toBeUndefined();
  });
});
