import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/database/mongo.config";
import { User } from "@/models/User";
import { registerSchema } from "@/validator/authValidationSchema";
import vine, { errors } from "@vinejs/vine";
import ErrorReporter from "@/validator/ErrorReporter";
import bcrypt from "bcryptjs";
export const dynamic = "force-dynamic";
import { signMobileToken, exactEmailMatch, normalizeEmail } from "@/lib/auth";
import { computeAgeFromDob, formatDateOfBirthIso, hasYuvaAccess, isYuvaAge, parseDateOfBirth } from "@/lib/yuva";

connect();

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    vine.errorReporter = () => new ErrorReporter();
    const validator = vine.compile(registerSchema);
    const output = await validator.validate(body);
    const normalizedEmail = normalizeEmail(output.email);

    let parsedDob: Date | null = null;
    if (output.dateOfBirth && String(output.dateOfBirth).trim()) {
      parsedDob = parseDateOfBirth(output.dateOfBirth);
      if (!parsedDob) {
        return NextResponse.json(
          { success: false, message: "Please enter a valid date of birth.", errors: { dateOfBirth: "Invalid date of birth." } },
          { status: 400 }
        );
      }
    }

    const existing = await User.findOne({ email: exactEmailMatch(normalizedEmail) });
    if (existing && !existing.seminarPreRegistered) {
      return NextResponse.json(
        { success: false, message: "Email is already registered." },
        { status: 409 }
      );
    }

    const salt = bcrypt.genSaltSync(10);
    const hashedPassword = bcrypt.hashSync(output.password, salt);

    let newUser: any;
    if (existing && existing.seminarPreRegistered) {
      existing.password = hashedPassword;
      existing.seminarPreRegistered = false;
      if (output.name) existing.name = output.name;
      if (output.city) existing.city = output.city;
      if (output.language) existing.language = output.language;
      if (output.meditationExperienceLevel) {
        existing.meditationExperienceLevel = output.meditationExperienceLevel;
      }
      if (parsedDob) existing.dateOfBirth = parsedDob;
      newUser = await existing.save();
    } else {
      output.password = hashedPassword;
      const createPayload: Record<string, any> = {
        ...output,
        email: normalizedEmail,
      };
      if (parsedDob) {
        createPayload.dateOfBirth = parsedDob;
      } else {
        delete createPayload.dateOfBirth;
      }
      createPayload.isYuvaShakti = false;

      newUser = await User.create(createPayload);
    }

    const token = signMobileToken({
      id: String(newUser._id),
      email: newUser.email,
      name: newUser.name,
      role: newUser.role || "User",
    });

    return NextResponse.json({
      success: true,
      token,
      user: {
        id: String(newUser._id),
        email: newUser.email,
        name: newUser.name || "",
        role: newUser.role || "User",
        dateOfBirth: formatDateOfBirthIso(newUser.dateOfBirth),
        age: computeAgeFromDob(newUser.dateOfBirth),
        isYuvaByAge: isYuvaAge(newUser.dateOfBirth),
        isYuvaShakti: hasYuvaAccess({ role: newUser.role, isYuvaShakti: newUser.isYuvaShakti }),
      },
    });
  } catch (error) {
    if (error instanceof errors.E_VALIDATION_ERROR) {
      return NextResponse.json(
        { success: false, message: "Validation error", errors: error.messages },
        { status: 400 }
      );
    }
    console.error("Mobile register error:", error);
    return NextResponse.json(
      { success: false, message: "Internal server error" },
      { status: 500 }
    );
  }
}
