import { describe, it, expect } from "vitest";
import { z } from "zod";

// Re-create the validation schemas from Auth.tsx for testing
const signInSchema = z.object({
  email: z.string().trim().email({ message: "Invalid email" }).max(255),
  password: z.string().min(6, { message: "Password must be at least 6 characters" }).max(128),
});

const signUpSchema = z.object({
  email: z.string().trim().email({ message: "Invalid email" }).max(255),
  password: z.string().min(8, { message: "Password must be at least 8 characters" }).max(128),
  full_name: z.string().trim().min(2, { message: "Name required" }).max(100),
  contact_number: z.string().trim().min(5).max(30),
  household_size: z.coerce.number().int().min(1).max(50),
  address: z.string().trim().min(5).max(500),
  government_id: z.string().trim().min(3).max(50),
});

describe("Auth validation schemas", () => {
  describe("signInSchema", () => {
    it("should validate correct credentials", () => {
      const result = signInSchema.safeParse({
        email: "user@example.com",
        password: "password123",
      });
      expect(result.success).toBe(true);
    });

    it("should reject invalid email", () => {
      const result = signInSchema.safeParse({
        email: "invalid-email",
        password: "password123",
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.errors[0].message).toBe("Invalid email");
      }
    });

    it("should reject short password", () => {
      const result = signInSchema.safeParse({
        email: "user@example.com",
        password: "12345",
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.errors[0].message).toBe("Password must be at least 6 characters");
      }
    });

    it("should reject empty fields", () => {
      const result = signInSchema.safeParse({
        email: "",
        password: "",
      });
      expect(result.success).toBe(false);
    });

    it("should trim email whitespace", () => {
      const result = signInSchema.safeParse({
        email: "  user@example.com  ",
        password: "password123",
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.email).toBe("user@example.com");
      }
    });

    it("should reject password longer than 128 chars", () => {
      const result = signInSchema.safeParse({
        email: "user@example.com",
        password: "a".repeat(129),
      });
      expect(result.success).toBe(false);
    });
  });

  describe("signUpSchema", () => {
    it("should validate complete beneficiary signup", () => {
      const result = signUpSchema.safeParse({
        email: "newuser@example.com",
        password: "securepassword123",
        full_name: "John Doe",
        contact_number: "+1234567890",
        household_size: "4",
        address: "123 Main St, City",
        government_id: "ID123456",
      });
      expect(result.success).toBe(true);
    });

    it("should reject password shorter than 8 characters", () => {
      const result = signUpSchema.safeParse({
        email: "newuser@example.com",
        password: "short",
        full_name: "John Doe",
        contact_number: "+1234567890",
        household_size: "4",
        address: "123 Main St, City",
        government_id: "ID123456",
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.errors[0].message).toBe("Password must be at least 8 characters");
      }
    });

    it("should reject empty name", () => {
      const result = signUpSchema.safeParse({
        email: "newuser@example.com",
        password: "securepassword123",
        full_name: "",
        contact_number: "+1234567890",
        household_size: "4",
        address: "123 Main St, City",
        government_id: "ID123456",
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.errors.some(e => e.message === "Name required")).toBe(true);
      }
    });

    it("should reject invalid household size", () => {
      const result = signUpSchema.safeParse({
        email: "newuser@example.com",
        password: "securepassword123",
        full_name: "John Doe",
        contact_number: "+1234567890",
        household_size: "0",
        address: "123 Main St, City",
        government_id: "ID123456",
      });
      expect(result.success).toBe(false);
    });

    it("should reject household size over 50", () => {
      const result = signUpSchema.safeParse({
        email: "newuser@example.com",
        password: "securepassword123",
        full_name: "John Doe",
        contact_number: "+1234567890",
        household_size: "51",
        address: "123 Main St, City",
        government_id: "ID123456",
      });
      expect(result.success).toBe(false);
    });

    it("should reject short address", () => {
      const result = signUpSchema.safeParse({
        email: "newuser@example.com",
        password: "securepassword123",
        full_name: "John Doe",
        contact_number: "+1234567890",
        household_size: "4",
        address: "123",
        government_id: "ID123456",
      });
      expect(result.success).toBe(false);
    });

    it("should reject short government ID", () => {
      const result = signUpSchema.safeParse({
        email: "newuser@example.com",
        password: "securepassword123",
        full_name: "John Doe",
        contact_number: "+1234567890",
        household_size: "4",
        address: "123 Main St, City",
        government_id: "12",
      });
      expect(result.success).toBe(false);
    });

    it("should coerce household_size string to number", () => {
      const result = signUpSchema.safeParse({
        email: "newuser@example.com",
        password: "securepassword123",
        full_name: "John Doe",
        contact_number: "+1234567890",
        household_size: "5",
        address: "123 Main St, City",
        government_id: "ID123456",
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(typeof result.data.household_size).toBe("number");
        expect(result.data.household_size).toBe(5);
      }
    });
  });
});
