import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  isWithinSeminarAutoWindow,
  normalizeSeminarPhone,
} from "@/lib/seminarOnboarding";

const { mockYuvaProfile, mockYuvaApplication } = vi.hoisted(() => ({
  mockYuvaProfile: {
    exists: vi.fn(async () => null),
    find: vi.fn(),
    findOne: vi.fn(),
    create: vi.fn(),
  },
  mockYuvaApplication: {
    findOne: vi.fn(() => ({
      sort: vi.fn(() => ({
        lean: vi.fn(async () => null),
      })),
    })),
  },
}));

vi.mock("@/models/YuvaProfile", () => ({
  YuvaProfile: mockYuvaProfile,
}));

vi.mock("@/models/YuvaApplication", () => ({
  YuvaApplication: mockYuvaApplication,
}));

import {
  ensureYuvaProfileForUser,
  parseSeminarInterestsToSkills,
  parseVolunteerInterests,
  syncMatchingYuvaUsersToDirectory,
} from "@/lib/yuvaDirectorySync";

describe("Yuva Seminar onboarding & Yuva Connect directory sync", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockYuvaProfile.exists.mockResolvedValue(null);
  });

  it("extracts matching Yuva skills and Volunteer roles from seminar interests", () => {
    expect(
      parseSeminarInterestsToSkills("I play Tabla, study BTech Software, and love event support")
    ).toEqual(["Tabla", "Tech / IT", "Event Support"]);

    const volunteer = parseVolunteerInterests("Tabla, software web design, and seminar logistics");
    expect(volunteer.roles).toEqual(
      expect.arrayContaining(["Follow-up", "Events", "Music", "Digital Support"])
    );
    expect(volunteer.interests).toEqual(
      expect.arrayContaining(["Events", "Music", "Tech / IT"])
    );
  });

  it("activates seminar auto-onboarding window from 1 Jan to 5 Jan 2027 IST", () => {
    expect(isWithinSeminarAutoWindow(new Date("2026-12-31T23:59:59.000+05:30"))).toBe(false);
    expect(isWithinSeminarAutoWindow(new Date("2027-01-02T09:00:00.000+05:30"))).toBe(true);
    expect(isWithinSeminarAutoWindow(new Date("2027-01-06T00:00:01.000+05:30"))).toBe(false);

    expect(normalizeSeminarPhone("+91 98765 43210").tenDigit).toBe("9876543210");
  });

  it("auto-provisions a public YuvaProfile with generated username for adult admin-approved Yuva users", async () => {
    mockYuvaProfile.findOne.mockResolvedValueOnce(null);
    mockYuvaProfile.create.mockImplementationOnce(async (doc: any) => ({
      ...doc,
      toObject: () => doc,
    }));

    const created = await ensureYuvaProfileForUser(
      {
        _id: "6773f1234567890abcdef123",
        name: "Pranav Vallabhaneni",
        city: "Hyderabad",
        centerInterest: "Chandanagar",
        language: "Telugu, English",
        dateOfBirth: new Date("2001-05-14T00:00:00.000Z"),
        isYuvaShakti: true,
      },
      { interests: "Tabla, Event Support", forcePublic: true }
    );

    expect(created).toBeTruthy();
    expect(created.isPublic).toBe(true);
    expect(created.username).toBe("pranav.vallabhaneni");
    expect(created.skills).toEqual(["Tabla", "Event Support"]);
    expect(created.languages).toEqual(["Telugu", "English"]);
    expect(created.bio).toBe("Tabla, Event Support");
  });

  it("syncs matching isYuvaShakti users without public profiles during directory search", async () => {
    const fakeUserModel = {
      find: vi.fn(() => ({
        limit: vi.fn(() => ({
          lean: vi.fn(async () => [
            {
              _id: "6773f1234567890abcdef999",
              name: "Vedant Kulkarni",
              city: "Pune",
              language: "Marathi, Hindi",
              isYuvaShakti: true,
            },
          ]),
        })),
      })),
    };

    mockYuvaProfile.find = vi.fn(() => ({
      lean: vi.fn(async () => []),
    })) as any;
    mockYuvaProfile.findOne.mockResolvedValueOnce(null);
    mockYuvaProfile.create.mockImplementationOnce(async (doc: any) => ({
      ...doc,
      toObject: () => doc,
    }));

    await syncMatchingYuvaUsersToDirectory(fakeUserModel, { q: "Vedant" });

    expect(mockYuvaProfile.create).toHaveBeenCalledTimes(1);
    expect(mockYuvaProfile.create.mock.calls[0][0]).toMatchObject({
      fullName: "Vedant Kulkarni",
      city: "Pune",
      isPublic: true,
      username: "vedant.kulkarni",
    });
  });
});
