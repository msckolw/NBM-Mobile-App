import { View, Text, Button, StyleSheet } from "react-native";
import { useForm, Controller } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import Input from "../../../components/common/Input";
import {registerApi} from "../../../api/auth";
import { devLog } from "../../../utils/devLog";
import {useDispatch} from 'react-redux';
import type {AppDispatch} from '../../../store';
import {setAuth} from '../store/authslice';
import type {RootStackScreenProps} from '../../../types/navigation';

type RegisterFormValues = {
  name: string;
  email: string;
  password: string;
};



const schema = yup.object({
  name: yup.string().required("Name is required"),
  email: yup.string().email("Invalid email").required("Email is required"),
  password: yup.string().min(6, "Min 6 chars").required("Password required"),
});

export default function RegisterScreen({
  navigation,
}: RootStackScreenProps<'RegisterScreen'>) {
  const dispatch = useDispatch<AppDispatch>();

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: yupResolver(schema),
  });

const onSubmit = async (data: RegisterFormValues) => {
  try {
    devLog('Register form submitted');

    const res = await registerApi(data);

    devLog('Register response received');

    const authPayload = {
      user: res?.data?.user,
      token: res?.data?.token,
    };
    dispatch(setAuth(authPayload));
  } catch (error) {
    devLog("Register error:", error);
  }
};

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Create Account</Text>

      <Controller
        control={control}
        name="name"
        render={({ field }) => (
          <Input
            label="Name"
            value={field.value}
            onChangeText={field.onChange}
            error={errors.name?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="email"
        render={({ field }) => (
          <Input
            label="Email"
            value={field.value}
            onChangeText={field.onChange}
            error={errors.email?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="password"
        render={({ field }) => (
          <Input
            label="Password"
            secureTextEntry
            value={field.value}
            onChangeText={field.onChange}
            error={errors.password?.message}
          />
        )}
      />

      <Button
        title={isSubmitting ? "Creating..." : "Register"}
        onPress={() => {
          handleSubmit(onSubmit)();
        }}
      />

      <Text style={styles.link} onPress={() => navigation.goBack()}>
        Already have an account? Login
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, justifyContent: "center" },
  title: { fontSize: 28, marginBottom: 20, fontWeight: "600",color:"#000" },
  link: { textAlign: "center", marginTop: 16, color: "blue" },
});
