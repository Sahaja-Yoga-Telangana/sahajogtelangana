import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/database/mongo.config";
import { User } from "@/models/User";
import { registerSchema } from "@/validator/authValidationSchema";
import vine, { errors } from "@vinejs/vine";
import ErrorReporter from "@/validator/ErrorReporter";
import bcrypt from "bcryptjs";
export const dynamic = "force-dynamic";
import { exactEmailMatch, normalizeEmail } from "@/lib/auth";
import { parseDateOfBirth } from "@/lib/yuva";

interface UserPayload {
  name: string;
  email: string;
  password: string;
  avtar?: string;
  dateOfBirth?: string;
}

connect();
export async function POST(request: NextRequest) {
  try {
    const body: UserPayload = await request.json();
    vine.errorReporter = () => new ErrorReporter();
    const validator = vine.compile(registerSchema);
    const output = await validator.validate(body);
    const normalizedEmail = normalizeEmail(output.email);

    let parsedDob: Date | null = null;
    if (output.dateOfBirth && String(output.dateOfBirth).trim()) {
      parsedDob = parseDateOfBirth(output.dateOfBirth);
      if (!parsedDob) {
        return NextResponse.json(
          { status: 400, errors: { dateOfBirth: "Please enter a valid date of birth." } },
          { status: 200 }
        );
      }
    }

    try {
      const user = await User.findOne({ email: exactEmailMatch(normalizedEmail) });
      if (user && !user.seminarPreRegistered) {
        return NextResponse.json(
          {
            status: 400,
            errors: {
              email: "Email is already used.",
            },
          },
          { status: 200 }
        );
      } else if (user && user.seminarPreRegistered) {
        const salt = bcrypt.genSaltSync(10);
        user.password = bcrypt.hashSync(output.password, salt);
        user.seminarPreRegistered = false;
        if (output.name) user.name = output.name;
        if (output.city) user.city = output.city;
        if (output.language) user.language = output.language;
        if (output.meditationExperienceLevel) {
          user.meditationExperienceLevel = output.meditationExperienceLevel;
        }
        if (parsedDob) user.dateOfBirth = parsedDob;
        await user.save();
        return NextResponse.json(
          { status: 200, msg: "User Created successfully!" },
          { status: 200 }
        );
      } else {
        // * To Hash the password
        const salt = bcrypt.genSaltSync(10);
        output.password = bcrypt.hashSync(output.password, salt);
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
        await User.create(createPayload);
        return NextResponse.json(
          { status: 200, msg: "User Created successfully!" },
          { status: 200 }
        );
      }
    } catch (error) {
      return NextResponse.json({ error }, { status: 500 });
    }
  } catch (error) {
    if (error instanceof errors.E_VALIDATION_ERROR) {
      return NextResponse.json(
        { status: 400, errors: error.messages },
        { status: 200 }
      );
    }
  }
}
