"use client";

import Link from "next/link";
import { Button, Checkbox, Form, Input, type FormInstance } from "antd";
import { Eye, EyeOff } from "lucide-react";
import { ROUTES } from "@/config/constants";
import { useSignup } from "../hooks/useSignup";
import type { RegisterFormValues, SignupKind } from "../types/auth.types";
import { CONSENT_RULES, EMAIL_RULES, FULL_NAME_RULES, NEW_PASSWORD_RULES } from "../utils/validation";
import { CardFooter, CardHeader, CardTitle, FormWrap, Small } from "../styles/auth.styles";
import AccountTypePicker from "./AccountTypePicker";
import FormErrorAlert from "./FormErrorAlert";

// Register step 1 (templates 01-auth/Register.html, Register--company.html).
// `form` lives in RegisterFlow, so "Change email" on step 2 comes back with the fields filled.
// The template's company note was dropped (user): it made the page scroll.

type RegisterFormProps = {
  form: FormInstance<RegisterFormValues>;
  initialKind: SignupKind;
  onCreated: (email: string) => void;
};

export default function RegisterForm({ form, initialKind, onCreated }: RegisterFormProps) {
  const { handleSubmit, isLoading, error, clearError } = useSignup((email) => {
    // Never keep a password around once it has done its job.
    form.setFieldValue("password", undefined);
    onCreated(email);
  });
  const kind = Form.useWatch("kind", form);

  return (
    <>
      <CardHeader>
        <CardTitle>Create your account</CardTitle>
        <Small>Step 1 of 2 · then we&apos;ll email you a 6-digit code.</Small>
      </CardHeader>

      <FormWrap>
        <Form<RegisterFormValues>
          form={form}
          name="register"
          layout="vertical"
          requiredMark={false}
          initialValues={{ kind: initialKind, consent: false }}
          onFinish={handleSubmit}
          onValuesChange={clearError}
          disabled={isLoading}
        >
          <Form.Item name="kind">
            <AccountTypePicker />
          </Form.Item>

          <Form.Item label="Full name" name="fullName" rules={FULL_NAME_RULES}>
            <Input placeholder="e.g. Priya Sharma" autoComplete="name" maxLength={100} />
          </Form.Item>

          <Form.Item label={kind === "company" ? "Work email" : "Email"} name="email" rules={EMAIL_RULES}>
            <Input type="email" placeholder="you@example.com" autoComplete="email" />
          </Form.Item>

          {/* Template's "8 to 72 characters." hint line moved into the placeholder: it made the page scroll. */}
          <Form.Item label="Password" name="password" rules={NEW_PASSWORD_RULES}>
            <Input.Password
              placeholder="8 to 72 characters"
              autoComplete="new-password"
              iconRender={(visible) => (visible ? <EyeOff size={18} /> : <Eye size={18} />)}
            />
          </Form.Item>

          <Form.Item name="consent" valuePropName="checked" rules={CONSENT_RULES}>
            <Checkbox>
              I agree to the <Link href={ROUTES.HOME}>Terms</Link> and <Link href={ROUTES.HOME}>Privacy Policy</Link>,
              and consent to Kaamsathi processing my data under India&apos;s DPDP Act. I can delete my account any time.
            </Checkbox>
          </Form.Item>

          <FormErrorAlert message={error} />

          <Button type="primary" htmlType="submit" size="large" block loading={isLoading}>
            {isLoading ? "Creating account" : "Create account"}
          </Button>
        </Form>
      </FormWrap>

      <CardFooter>
        Already have an account? <Link href={ROUTES.LOGIN}>Sign in</Link>
      </CardFooter>
    </>
  );
}
