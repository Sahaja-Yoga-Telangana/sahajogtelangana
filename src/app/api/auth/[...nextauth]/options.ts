import { connect } from "@/database/mongo.config";
import Credentials from "next-auth/providers/credentials";
import GithubProvider from "next-auth/providers/github";
import GoogleProvider from "next-auth/providers/google";
import { AuthOptions, ISODateString, User } from "next-auth";
import { User as UserModel } from "@/models/User";
import { JWT } from "next-auth/jwt";
import bcrypt from "bcryptjs";
import { exactEmailMatch, normalizeEmail } from "@/lib/auth";
import { formatDateOfBirthIso, hasYuvaAccess } from "@/lib/yuva";

export type CustomSession = {
  user?: CustomUser;
  expires: ISODateString;
};

export type CustomUser = {
  id?: string | null;
  name?: string | null;
  email?: string | null;
  role?: string | null;
  isYuvaShakti?: boolean;
  dateOfBirth?: string | null;
  avatar?: string | null;
};

export const authOptions: AuthOptions = {
  pages: {
    signIn: "/login",
  },

  // debug: process.env.NODE_ENV === "development",
  debug: true,

  callbacks: {
    async signIn({ user, account, profile, email, credentials }) {
      await connect();
      try {
        const normalizedEmail = normalizeEmail(user.email);
        if (!normalizedEmail) return false;

        const findUser = await UserModel.findOne({ email: exactEmailMatch(normalizedEmail) });
        if (findUser) {
          let dirty = false;
          if (findUser.email !== normalizedEmail) {
            findUser.email = normalizedEmail;
            dirty = true;
          }
          if (findUser.seminarPreRegistered) {
            findUser.seminarPreRegistered = false;
            dirty = true;
          }
          if (dirty) {
            await findUser.save().catch(() => {});
          }
          return true;
        }
        const name = user.name || normalizedEmail.split("@")[0] || "User";
        await UserModel.create({
          email: normalizedEmail,
          name: name.length < 2 ? `${name} User` : name,
          role: "User",
        });
        return true;
      } catch (error) {
        console.error("The sign-in callback error is:", error);
        return false;
      }
    },

    async jwt({ token, user, trigger }: { token: JWT; user?: CustomUser; trigger?: string }) {
      if (user) {
        await connect();
        const normalizedEmail = normalizeEmail(user.email);
        const dbUser = normalizedEmail
          ? ((await UserModel.findOne(
              { email: exactEmailMatch(normalizedEmail) },
              { _id: 1, role: 1, name: 1, email: 1, isYuvaShakti: 1, dateOfBirth: 1 }
            ).lean()) as any)
          : null;

        if (dbUser) {
          user.role = dbUser.role || "User";
          user.dateOfBirth = formatDateOfBirthIso(dbUser.dateOfBirth);
          user.isYuvaShakti = hasYuvaAccess({
            role: dbUser.role,
            isYuvaShakti: dbUser.isYuvaShakti,
            dateOfBirth: dbUser.dateOfBirth,
          });
          user.id = String(dbUser._id);
          user.email = dbUser.email || normalizedEmail;
          user.name = dbUser.name || user.name;
        } else {
          console.warn("[nextauth][jwt] User missing in DB during sign-in, defaulting role to User:", normalizedEmail);
          user.role = "User";
          user.dateOfBirth = "";
          user.isYuvaShakti = false;
          user.email = normalizedEmail || user.email;
        }

        token.user = user;
        (token as any).roleCheckedAt = Date.now();
      } else {
        const ROLE_CHECK_INTERVAL_MS = 5 * 60 * 1000;
        const lastChecked = Number((token as any).roleCheckedAt || 0);
        const shouldRefresh =
          trigger === "update" ||
          !lastChecked ||
          Date.now() - lastChecked >= ROLE_CHECK_INTERVAL_MS;

        const tokenUser = (token.user || {}) as CustomUser;
        const normalizedEmail = normalizeEmail(tokenUser.email || token.email);
        if (shouldRefresh && normalizedEmail) {
          try {
            await connect();
            const dbUser = (await UserModel.findOne(
              { email: exactEmailMatch(normalizedEmail) },
              { _id: 1, role: 1, name: 1, email: 1, isYuvaShakti: 1, dateOfBirth: 1 }
            ).lean()) as any;
            if (dbUser) {
              token.user = {
                ...tokenUser,
                id: String(dbUser._id),
                email: dbUser.email || normalizedEmail,
                name: dbUser.name || tokenUser.name,
                role: dbUser.role || "User",
                dateOfBirth: formatDateOfBirthIso(dbUser.dateOfBirth),
                isYuvaShakti: hasYuvaAccess({
                  role: dbUser.role,
                  isYuvaShakti: dbUser.isYuvaShakti,
                  dateOfBirth: dbUser.dateOfBirth,
                }),
              };
            } else if (trigger === "update") {
              console.warn("[nextauth][jwt] Refresh skipped; user missing in DB:", normalizedEmail);
            }
            (token as any).roleCheckedAt = Date.now();
          } catch (error) {
            console.error("[nextauth][jwt] Failed to refresh role from DB:", error);
          }
        }
      }
      return token;
    },

    async session({
      session,
      token,
      user,
    }: {
      session: CustomSession;
      token: JWT;
      user: User;
    }) {
      // console.log("Session Callback - Token:", JSON.stringify(token));
      // console.log("Session Callback - User:", JSON.stringify(user));
      // console.log("Session Callback - Initial Session:", JSON.stringify(session));
      session.user = token.user as CustomUser;
      // console.log("Session Callback - Modified Session:", JSON.stringify(session));
      return session;
    },

  },
  providers: [
    Credentials({
      name: "Welcome Back",
      type: "credentials",

      // defining input for next auth
      credentials: {
        email: {
          label: "Email",
          type: "email",
          placeholder: "Enter your email",
        },
        password: { label: "Password", type: "password" },
      },

      async authorize(credentials, req) {
        // * Connect to the MongoDb
        await connect();
        const normalizedEmail = normalizeEmail(credentials?.email);
        if (!normalizedEmail) return null;
        const user = await UserModel.findOne({ email: exactEmailMatch(normalizedEmail) });
        if (user) {
          // Check password if it exists (for credential provider)
          if (credentials?.password && user.password) {
            const isPasswordCorrect = await bcrypt.compare(
              credentials.password,
              user.password
            );
            if (isPasswordCorrect) {
              return user;
            } else {
              return null;
            }
          }
          // For OAuth providers that don't use password
          return user;
        } else {
          return null;
        }
      },
    }),

    GithubProvider({
      clientId: process.env.GITHUB_CLIENT_ID!,
      clientSecret: process.env.GITHUB_CLIENT_SECRET!,
    }),

    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
    }),
    // ...add more providers here
  ],
};
