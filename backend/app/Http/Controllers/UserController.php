<?php

namespace App\Http\Controllers;
use App\Models\Habilite;
use App\Models\User;
use Illuminate\Http\Request;
use Tymon\JWTAuth\Facades\JWTAuth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
class UserController extends Controller
{
    public function login(Request $request)
{
    $request->validate([
        'email' => 'required|email',
        'password' => 'required',
    ]);

    $user = User::with("typeUser")->where('email', $request->email)->first();

    // Même réponse dans les deux cas : on ne révèle pas quels e-mails existent
    if (!$user || !Hash::check($request->password, $user->password)) {
        return response()->json(["message" => "Identifiants incorrects", "error" => true], 401);
    }

    if ($user->restraction) {
        return response()->json(["message" => "Ce compte est désactivé.", "error" => true], 403);
    }
    $token = JWTAuth::fromUser($user);

    // Store the token in the database
    $user->update(['activeSession' => $token]);

    return response()->json(['token' => $token, 'user' => $user,"error"=>false]);
}

    public function logout(Request $request)
    {
        $request->user()->update(['activeSession' => null]);
        JWTAuth::invalidate(JWTAuth::getToken());
        return response()->json(['message' => 'User logged out successfully']);
    }

    public function motDePasse(Request $request)
    {
        $d = $request->validate(['actuel' => 'required|string', 'nouveau' => 'required|string|min:8|confirmed|different:actuel']);
        abort_unless(Hash::check($d['actuel'], $request->user()->password), 422, 'Le mot de passe actuel est faux.');
        $request->user()->update(['password' => Hash::make($d['nouveau'])]);

        return response()->json(['message' => 'Mot de passe changé']);
    }

    public function verifyToken(Request $request)
    {
        return response()->json(['valid' => true]);
    }
    
    public function create(Request $request)
    {
        $validatedData = $request->validate([
            'name' => 'required|string',
            'prenom' => 'required|string',
            'cin' => 'required|string|unique:users',
            'email' => 'required|email|unique:users',
            'password' => 'required|string|min:8',
            'typeUser' => 'nullable|exists:type_user,id_type',
        ]);

        $validatedData['password'] = Hash::make($validatedData['password']);

        $user = new User($validatedData);
        $user->typeUserIdType = $validatedData['typeUser'] ?? null;
        $user->save();

        return response()->json(['message' => 'User created successfully', 'user' => $user, 'error' => false], 201);
    }

    public function update(Request $request, $id)
    {
        $user = User::findOrFail($id);

        $validatedData = $request->validate([
            'name' => 'string',
            'prenom' => 'string',
            'cin' => 'string|unique:users,cin,'.$user->id_user.',id_user',
            'email' => 'email|unique:users,email,'.$user->id_user.',id_user',
            'password' => 'string|min:8',
            'restraction' => 'nullable|boolean',
            'typeUser' => 'nullable|exists:type_user,id_type',
        ]);

        if ($request->has('password')) {
            $validatedData['password'] = Hash::make($validatedData['password']);
        }

        $moi = $user->is($request->user());
        abort_if($moi && ($validatedData['restraction'] ?? false), 422, 'Vous ne pouvez pas désactiver votre propre compte.');
        abort_if($moi && isset($validatedData['typeUser']) && (int) $validatedData['typeUser'] !== (int) $user->typeUserIdType, 422, 'Vous ne pouvez pas changer votre propre rôle.');
        $user->fill($validatedData);
        if (!empty($validatedData['typeUser'])) {
            $user->typeUserIdType = $validatedData['typeUser'];
        }
        $user->save();

        return response()->json(['message' => 'User updated successfully', 'user' => $user]);
    }

    public function show(Request $request, $id)
    {
        abort_unless($request->user()->peutAcceder($id), 403);

        $user = User::with('typeUser')->findOrFail($id);
        return response()->json(['user' => $user]);
    }


    public function delete(Request $request, $id)
    {
        $user = User::findOrFail($id);
        abort_if($user->is($request->user()), 422, 'Vous ne pouvez pas supprimer votre propre compte.');
        $fichiers = Habilite::where('userIdUser', $id)->pluck('label')->all();
        $user->delete();
        Storage::disk('local')->delete($fichiers);
        return response()->json(['message' => 'User deleted successfully']);
    }


    public function index()
    {
        $users = User::with("typeUser")->get();
        return response()->json(['users' => $users,"error"=>false]);
    }

    public function chantiersUtilisateur(Request $request, $id)
    {
        abort_unless($request->user()->peutAcceder($id), 403);

        // Récupérer l'utilisateur avec les chantiers associés
        $user = User::with('chantiers')->findOrFail($id);
        
        // Maintenant, vous pouvez accéder aux chantiers de l'utilisateur
        $chantiers = $user->chantiers->unique('id_Chantier')->values();

        // Retourner les chantiers associés à l'utilisateur
        return response()->json(['chantiers' => $chantiers, "error" => false]);
    }
}
