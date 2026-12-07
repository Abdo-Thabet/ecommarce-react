import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { api, errorMessage } from "../lib/api";
import {
  accountSchema,
  addressSchema,
  type AccountValues,
  type AddressValues,
} from "../lib/validation";
import { queryKeys } from "../lib/queryKeys";
import { userIdFromToken } from "../lib/auth";
import { useApp } from "../store/AppContext";
import type { Address, SingleResponse, User } from "../types";
import Icon from "../icons";

export default function Profile() {
  const { user, setUser, token, toast, signOut, cartCount, wishlist } = useApp();
  const queryClient = useQueryClient();

  const {
    register: registerAccount,
    handleSubmit: handleAccountSubmit,
    setValue: setAccountValue,
    getFieldState: getAccountFieldState,
    formState: { errors: accountErrors },
  } = useForm<AccountValues>({
    resolver: zodResolver(accountSchema),
    defaultValues: { name: user?.name || "", email: user?.email || "", phone: user?.phone || "" },
  });

  const {
    register: registerAddress,
    handleSubmit: handleAddressSubmit,
    reset: resetAddress,
    formState: { errors: addressErrors },
  } = useForm<AddressValues>({
    resolver: zodResolver(addressSchema),
    defaultValues: { name: "", details: "", phone: "", city: "" },
  });

  const userId = token ? userIdFromToken(token) : "";

  // The sign-in response does not include the phone number, so read the full
  // profile once to prefill the account form.
  const profileQuery = useQuery({
    queryKey: queryKeys.userProfile(userId),
    enabled: Boolean(token && userId),
    queryFn: async () => {
      const response = await api<SingleResponse<User>>("/users/" + userId);
      return { name: response.data.name, email: response.data.email, phone: response.data.phone ?? "" };
    },
  });

  const addressesQuery = useQuery({
    queryKey: queryKeys.addresses,
    enabled: Boolean(token),
    queryFn: async () => (await api<{ data: Address[] }>("/addresses")).data ?? [],
  });
  const addresses = addressesQuery.data ?? [];

  // The sign-in response has no phone number, so fill it in from the profile
  // request - but never overwrite something the user has already typed.
  useEffect(() => {
    const phone = profileQuery.data?.phone;
    if (phone && !getAccountFieldState("phone").isDirty) {
      setAccountValue("phone", phone, { shouldValidate: true });
    }
  }, [profileQuery.data?.phone, getAccountFieldState, setAccountValue]);

  const updateAccountMutation = useMutation({
    mutationFn: (values: AccountValues) => {
      // The API answers "E-mail already in use" whenever the email is resent,
      // so only send it when the user actually changed it.
      const body: { name: string; phone: string; email?: string } = {
        name: values.name,
        phone: values.phone,
      };
      if (values.email !== (profileQuery.data?.email ?? user?.email ?? "")) body.email = values.email;
      return api<{ user: User }>("/users/updateMe", { method: "PUT", body });
    },
    onSuccess: (data, values) => {
      if (user) setUser({ ...user, ...values, ...(data?.user ?? {}) });
      queryClient.invalidateQueries({ queryKey: queryKeys.userProfile(userId) });
      toast("Your details have been updated");
    },
    onError: (error) => toast(errorMessage(error), "error"),
  });

  const addAddressMutation = useMutation({
    mutationFn: (values: AddressValues) => api("/addresses", { method: "POST", body: values }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.addresses });
      resetAddress({ name: "", details: "", phone: "", city: "" });
      toast("Address added");
    },
    onError: (error) => toast(errorMessage(error), "error"),
  });

  const deleteAddressMutation = useMutation({
    mutationFn: (id: string) => api("/addresses/" + id, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.addresses });
      toast("Address deleted");
    },
    onError: (error) => toast(errorMessage(error), "error"),
  });

  if (!token) return (
    <div className="container mx-auto px-4 py-20 text-center">
      <h1 className="text-2xl font-bold text-gray-900 mb-3">Sign in to view your profile</h1>
      <a href="/login?callbackUrl=/profile" className="inline-flex items-center gap-2 bg-primary-600 text-white py-3 px-6 rounded-xl font-semibold hover:bg-primary-700">Sign In</a>
    </div>
  );

  const save = (values: AccountValues) => updateAccountMutation.mutate(values);
  const addAddress = (values: AddressValues) => addAddressMutation.mutate(values);
  const delAddress = (id: string) => deleteAddressMutation.mutate(id);

  return (
    <div className="min-h-screen bg-gray-50/50">
      <div className="container mx-auto px-4 py-10">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center text-2xl font-bold">{(user?.name || "U").slice(0, 1).toUpperCase()}</div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{user?.name || "My Account"}</h1>
              <p className="text-gray-500 text-sm">{user?.email}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <a href="/orders" className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50"><Icon name="fas:box" /> My Orders</a>
            <button onClick={signOut} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-gray-200 text-sm font-medium text-red-600 hover:bg-red-50"><Icon name="fas:xmark" /> Sign Out</button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <a href="/orders" className="bg-white rounded-xl shadow-sm p-5 flex items-center gap-4 hover:shadow-md transition">
            <div className="w-12 h-12 rounded-full bg-primary-100 text-primary-600 flex items-center justify-center"><Icon name="fas:box" /></div>
            <div><div className="text-sm text-gray-500">Orders</div><div className="font-bold text-gray-900">View history</div></div>
          </a>
          <a href="/cart" className="bg-white rounded-xl shadow-sm p-5 flex items-center gap-4 hover:shadow-md transition">
            <div className="w-12 h-12 rounded-full bg-primary-100 text-primary-600 flex items-center justify-center"><Icon name="fas:cart-shopping" /></div>
            <div><div className="text-sm text-gray-500">Cart</div><div className="font-bold text-gray-900">{cartCount} items</div></div>
          </a>
          <a href="/wishlist" className="bg-white rounded-xl shadow-sm p-5 flex items-center gap-4 hover:shadow-md transition">
            <div className="w-12 h-12 rounded-full bg-primary-100 text-primary-600 flex items-center justify-center"><Icon name="far:heart" /></div>
            <div><div className="text-sm text-gray-500">Wishlist</div><div className="font-bold text-gray-900">{wishlist.length} saved</div></div>
          </a>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-4">Account details</h2>
            <form onSubmit={handleAccountSubmit(save)} className="space-y-4" noValidate>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                <input className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:outline-none focus:border-primary-500" aria-invalid={accountErrors.name ? "true" : "false"} {...registerAccount("name")} />
                {accountErrors.name && <p className="mt-1 text-sm text-red-600">{accountErrors.name.message}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input type="email" className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:outline-none focus:border-primary-500" aria-invalid={accountErrors.email ? "true" : "false"} {...registerAccount("email")} />
                {accountErrors.email && <p className="mt-1 text-sm text-red-600">{accountErrors.email.message}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                <input className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:outline-none focus:border-primary-500" aria-invalid={accountErrors.phone ? "true" : "false"} {...registerAccount("phone")} />
                {accountErrors.phone && <p className="mt-1 text-sm text-red-600">{accountErrors.phone.message}</p>}
              </div>
              <div className="flex items-center gap-3">
                <button type="submit" disabled={updateAccountMutation.isPending} className="px-6 py-2.5 rounded-xl bg-primary-600 text-white font-semibold hover:bg-primary-700 disabled:opacity-60">{updateAccountMutation.isPending ? "Saving..." : "Save changes"}</button>
                <a href="/profile/change-password" className="px-6 py-2.5 rounded-xl border-2 border-gray-200 text-gray-700 font-semibold hover:border-primary-300 hover:text-primary-600">Change password</a>
              </div>
            </form>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-4">My addresses</h2>
            <div className="space-y-2 mb-4">
              {addresses.length === 0 && <p className="text-sm text-gray-500">No saved addresses yet.</p>}
              {addresses.map((a) => (
                <div key={a._id} className="flex items-start justify-between gap-3 border border-gray-100 rounded-lg p-3">
                  <div className="text-sm">
                    <div className="font-semibold text-gray-800">{a.name || "Address"}</div>
                    <div className="text-gray-500">{a.details}, {a.city}</div>
                    <div className="text-gray-400 text-xs">{a.phone}</div>
                  </div>
                  <button onClick={() => delAddress(a._id)} className="text-red-500 hover:text-red-600 p-2" title="Delete"><Icon name="fas:xmark" /></button>
                </div>
              ))}
            </div>
            <form onSubmit={handleAddressSubmit(addAddress)} className="space-y-3 border-t border-gray-100 pt-4" noValidate>
              <div className="grid grid-cols-2 gap-3">
                <input placeholder="Label (Home)" className="px-3 py-2 rounded-lg border-2 border-gray-200 text-sm focus:outline-none focus:border-primary-500" {...registerAddress("name")} />
                <input placeholder="City" className="px-3 py-2 rounded-lg border-2 border-gray-200 text-sm focus:outline-none focus:border-primary-500" aria-invalid={addressErrors.city ? "true" : "false"} {...registerAddress("city")} />
                {addressErrors.city && <p className="col-span-2 text-sm text-red-600">{addressErrors.city.message}</p>}
              </div>
              <input placeholder="Address details" className="w-full px-3 py-2 rounded-lg border-2 border-gray-200 text-sm focus:outline-none focus:border-primary-500" aria-invalid={addressErrors.details ? "true" : "false"} {...registerAddress("details")} />
              {addressErrors.details && <p className="text-sm text-red-600">{addressErrors.details.message}</p>}
              <input placeholder="Phone" className="w-full px-3 py-2 rounded-lg border-2 border-gray-200 text-sm focus:outline-none focus:border-primary-500" aria-invalid={addressErrors.phone ? "true" : "false"} {...registerAddress("phone")} />
              {addressErrors.phone && <p className="text-sm text-red-600">{addressErrors.phone.message}</p>}
              <button className="px-6 py-2.5 rounded-xl bg-gray-900 text-white font-semibold hover:bg-gray-800">Add address</button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
