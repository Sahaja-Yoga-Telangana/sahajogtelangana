import { User } from "@/models/User";
import { NextRequest, NextResponse } from "next/server";
import Cryptr from "cryptr";
import Env from "@/config/env";
import { connect } from "@/database/mongo.config";
import bcrypt from "bcryptjs";
export const dynamic = "force-dynamic";
import { exactEmailMatch, normalizeEmail } from "@/lib/auth";

connect();

export async function POST(request: NextRequest) {
  const payload: ResetPasswordPayload = await request.json();

  // TODO: You have to add validation here to check both passwords are sameconst submitForm = async () => {
    if (payload.password !== payload.password_confirmation) {
      return NextResponse.json({
        status: 400,
        message: "Passwords do not match. Please ensure the password and confirm password are the same.",
      });
    }

  // * Decrypt string
  const crypter = new Cryptr(Env.SECRET_KEY);
  const email = normalizeEmail(crypter.decrypt(payload.email));

  const user = await User.findOne({
    email: exactEmailMatch(email),
    password_reset_token: payload.signature,
  });
  
  if (user == null || user == undefined) {
    return NextResponse.json({
      status: 400,
      message: "Reset url is not correct. pls double check it .",
    });
  }

  const salt = bcrypt.genSaltSync(10);
  user.password = bcrypt.hashSync(payload.password, salt);
  user.password_reset_token = null;
  await user.save();

  return NextResponse.json({
    status: 200,
    message: "Password changed successfully. please login with new password.",
  });
}
