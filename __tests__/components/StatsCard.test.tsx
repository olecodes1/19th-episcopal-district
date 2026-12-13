/**
 * Tests for components/dashboard/StatsCard
 */

import { render, screen } from "@testing-library/react";
import StatsCard from "@/components/dashboard/StatsCard";

describe("StatsCard", () => {
  it("renders label and value", () => {
    render(<StatsCard label="Total Members" value={1234} />);
    expect(screen.getByText("Total Members")).toBeInTheDocument();
    expect(screen.getByText("1234")).toBeInTheDocument();
  });

  it("renders subtitle when provided", () => {
    render(<StatsCard label="Churches" value={42} subtitle="≥1 YPD member" />);
    expect(screen.getByText("≥1 YPD member")).toBeInTheDocument();
  });

  it("does not render subtitle when not provided", () => {
    render(<StatsCard label="Events" value={5} />);
    expect(screen.queryByText("≥1 YPD member")).not.toBeInTheDocument();
  });

  it("renders string value", () => {
    render(<StatsCard label="Status" value="Active" />);
    expect(screen.getByText("Active")).toBeInTheDocument();
  });
});
