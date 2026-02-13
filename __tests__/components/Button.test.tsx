/**
 * @jest-environment jsdom
 */

import { render, screen, fireEvent } from "@testing-library/react";
import { Button, IconButton, ButtonGroup } from "@/components/ui/Button";

describe("Button", () => {
  describe("rendering", () => {
    it("should render with default props", () => {
      render(<Button>Click me</Button>);

      const button = screen.getByRole("button", { name: /click me/i });
      expect(button).toBeInTheDocument();
    });

    it("should render with children", () => {
      render(<Button>Test Button</Button>);

      expect(screen.getByText("Test Button")).toBeInTheDocument();
    });

    it("should apply custom className", () => {
      render(<Button className="custom-class">Button</Button>);

      const button = screen.getByRole("button");
      expect(button).toHaveClass("custom-class");
    });
  });

  describe("variants", () => {
    it("should render primary variant", () => {
      render(<Button variant="primary">Primary</Button>);

      const button = screen.getByRole("button");
      expect(button).toHaveClass("bg-charcoal-900");
    });

    it("should render secondary variant", () => {
      render(<Button variant="secondary">Secondary</Button>);

      const button = screen.getByRole("button");
      expect(button).toHaveClass("bg-cream-100");
    });

    it("should render outline variant", () => {
      render(<Button variant="outline">Outline</Button>);

      const button = screen.getByRole("button");
      expect(button).toHaveClass("border");
    });

    it("should render ghost variant", () => {
      render(<Button variant="ghost">Ghost</Button>);

      const button = screen.getByRole("button");
      expect(button).toHaveClass("bg-transparent");
    });

    it("should render danger variant", () => {
      render(<Button variant="danger">Danger</Button>);

      const button = screen.getByRole("button");
      expect(button).toHaveClass("bg-terracotta-600");
    });
  });

  describe("sizes", () => {
    it("should render small size", () => {
      render(<Button size="sm">Small</Button>);

      const button = screen.getByRole("button");
      expect(button).toHaveClass("h-8");
    });

    it("should render medium size (default)", () => {
      render(<Button size="md">Medium</Button>);

      const button = screen.getByRole("button");
      expect(button).toHaveClass("h-10");
    });

    it("should render large size", () => {
      render(<Button size="lg">Large</Button>);

      const button = screen.getByRole("button");
      expect(button).toHaveClass("h-12");
    });
  });

  describe("states", () => {
    it("should handle disabled state", () => {
      render(<Button disabled>Disabled</Button>);

      const button = screen.getByRole("button");
      expect(button).toBeDisabled();
      expect(button).toHaveClass("disabled:opacity-50");
    });

    it("should handle loading state", () => {
      render(<Button loading>Loading</Button>);

      const button = screen.getByRole("button");
      expect(button).toBeDisabled();
      expect(button).toHaveClass("cursor-wait");
    });

    it("should show spinner when loading", () => {
      render(<Button loading>Loading</Button>);

      // Check for spinner SVG
      const spinner = document.querySelector("svg.animate-spin");
      expect(spinner).toBeInTheDocument();
    });

    it("should render fullWidth", () => {
      render(<Button fullWidth>Full Width</Button>);

      const button = screen.getByRole("button");
      expect(button).toHaveClass("w-full");
    });
  });

  describe("interactions", () => {
    it("should call onClick when clicked", () => {
      const handleClick = jest.fn();
      render(<Button onClick={handleClick}>Click</Button>);

      fireEvent.click(screen.getByRole("button"));
      expect(handleClick).toHaveBeenCalledTimes(1);
    });

    it("should not call onClick when disabled", () => {
      const handleClick = jest.fn();
      render(<Button onClick={handleClick} disabled>Click</Button>);

      fireEvent.click(screen.getByRole("button"));
      expect(handleClick).not.toHaveBeenCalled();
    });

    it("should not call onClick when loading", () => {
      const handleClick = jest.fn();
      render(<Button onClick={handleClick} loading>Click</Button>);

      fireEvent.click(screen.getByRole("button"));
      expect(handleClick).not.toHaveBeenCalled();
    });
  });

  describe("icons", () => {
    it("should render left icon", () => {
      const Icon = () => <span data-testid="left-icon">Icon</span>;
      render(<Button leftIcon={<Icon />}>With Icon</Button>);

      expect(screen.getByTestId("left-icon")).toBeInTheDocument();
    });

    it("should render right icon", () => {
      const Icon = () => <span data-testid="right-icon">Icon</span>;
      render(<Button rightIcon={<Icon />}>With Icon</Button>);

      expect(screen.getByTestId("right-icon")).toBeInTheDocument();
    });
  });

  describe("as prop (polymorphism)", () => {
    it("should render as a link when as='a'", () => {
      render(
        <Button as="a" href="/test">
          Link Button
        </Button>
      );

      const link = screen.getByRole("link", { name: /link button/i });
      expect(link).toBeInTheDocument();
      expect(link).toHaveAttribute("href", "/test");
    });
  });
});

describe("IconButton", () => {
  it("should render with icon", () => {
    const Icon = () => <span data-testid="icon">X</span>;
    render(<IconButton icon={<Icon />} aria-label="Close" />);

    const button = screen.getByRole("button", { name: /close/i });
    expect(button).toBeInTheDocument();
    expect(screen.getByTestId("icon")).toBeInTheDocument();
  });

  it("should have square dimensions", () => {
    const Icon = () => <span>X</span>;
    render(<IconButton icon={<Icon />} aria-label="Icon" size="md" />);

    const button = screen.getByRole("button");
    expect(button).toHaveClass("aspect-square");
  });

  it("should support different sizes", () => {
    const Icon = () => <span>X</span>;

    const { rerender } = render(
      <IconButton icon={<Icon />} aria-label="Icon" size="sm" />
    );
    expect(screen.getByRole("button")).toHaveClass("h-8");

    rerender(<IconButton icon={<Icon />} aria-label="Icon" size="lg" />);
    expect(screen.getByRole("button")).toHaveClass("h-12");
  });
});

describe("ButtonGroup", () => {
  it("should render children", () => {
    render(
      <ButtonGroup>
        <Button>One</Button>
        <Button>Two</Button>
        <Button>Three</Button>
      </ButtonGroup>
    );

    expect(screen.getByText("One")).toBeInTheDocument();
    expect(screen.getByText("Two")).toBeInTheDocument();
    expect(screen.getByText("Three")).toBeInTheDocument();
  });

  it("should apply connected styling", () => {
    render(
      <ButtonGroup>
        <Button>One</Button>
        <Button>Two</Button>
      </ButtonGroup>
    );

    const container = screen.getByText("One").parentElement?.parentElement;
    expect(container).toHaveClass("flex");
  });

  it("should support vertical orientation", () => {
    render(
      <ButtonGroup orientation="vertical">
        <Button>One</Button>
        <Button>Two</Button>
      </ButtonGroup>
    );

    const container = screen.getByText("One").parentElement?.parentElement;
    expect(container).toHaveClass("flex-col");
  });
});
